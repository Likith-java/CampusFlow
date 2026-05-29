const db = require('../config/db');

function timeToMinutes(t) {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

function getNextDate(dateStr) {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
}

function findGaps(busy, searchStart, searchEnd, duration) {
  const gaps = [];
  let cursor = searchStart;
  for (const b of busy) {
    if (cursor < b.start) {
      const gapLen = b.start - cursor;
      if (gapLen >= duration) {
        gaps.push({ start: cursor, end: cursor + duration });
      }
    }
    cursor = Math.max(cursor, b.end);
  }
  if (cursor < searchEnd) {
    const gapLen = searchEnd - cursor;
    if (gapLen >= duration) {
      gaps.push({ start: cursor, end: cursor + duration });
    }
  }
  return gaps;
}

exports.getSuggestions = async (req, res) => {
  const { resource_id, equipment_id, date, start_time, end_time, preference } = req.query;

  if (!date || !start_time || !end_time) {
    return res.status(400).json({ error: 'date, start_time, and end_time are required.' });
  }

  try {
    const alternative_resources = [];
    const alternative_times = [];

    const requestedStart = timeToMinutes(start_time);
    const requestedEnd = timeToMinutes(end_time);
    const duration = requestedEnd - requestedStart;

    // --- RESOURCE SUGGESTIONS ---
    if (resource_id) {
      const [resourceRows] = await db.execute(
        'SELECT type, capacity FROM RESOURCES WHERE resource_id = ?',
        [resource_id]
      );

      if (resourceRows.length > 0) {
        const { type, capacity } = resourceRows[0];

        const [candidates] = await db.execute(
          `SELECT * FROM RESOURCES
           WHERE type = ?
             AND resource_id != ?
             AND capacity BETWEEN ? * 0.8 AND ? * 1.2
             AND (status IS NULL OR status = 'active')`,
          [type, resource_id, capacity, capacity]
        );

        for (const candidate of candidates) {
          const [conflicts] = await db.execute(
            `SELECT booking_id FROM BOOKINGS
             WHERE resource_id = ? AND booking_date = ?
               AND status IN ('Approved', 'Pending')
               AND (start_time < ? AND end_time > ?)`,
            [candidate.resource_id, date, end_time, start_time]
          );

          if (conflicts.length === 0) {
            const capRatio = Math.min(capacity, candidate.capacity) / Math.max(capacity, candidate.capacity);
            let confidence = 0.8;
            if (capRatio >= 1) confidence = 1.0;
            else if (capRatio >= 0.8) confidence = 0.9;
            alternative_resources.push({
              resource_id: candidate.resource_id,
              name: candidate.name,
              type: candidate.type,
              capacity: candidate.capacity,
              location: candidate.location,
              start_time,
              end_time,
              confidence: Math.round(confidence * 100) / 100,
            });
          }
        }
      }

      // Alternative times for original resource
      const [bookings] = await db.execute(
        `SELECT start_time, end_time FROM BOOKINGS
         WHERE resource_id = ? AND booking_date = ?
           AND status IN ('Approved', 'Pending')
         ORDER BY start_time ASC`,
        [resource_id, date]
      );

      const searchStart = Math.max(0, requestedStart - 120);
      const searchEnd = Math.min(1440, requestedEnd + 120);
      const busy = bookings.map(b => ({ start: timeToMinutes(b.start_time), end: timeToMinutes(b.end_time) }));
      const gaps = findGaps(busy, searchStart, searchEnd, duration);

      for (const gap of gaps) {
        const gapStartStr = `${String(Math.floor(gap.start / 60)).padStart(2, '0')}:${String(gap.start % 60).padStart(2, '0')}`;
        const gapEndStr = `${String(Math.floor(gap.end / 60)).padStart(2, '0')}:${String(gap.end % 60).padStart(2, '0')}`;
        const diffFromRequested = Math.abs(gap.start - requestedStart);
        let confidence = 0.7;
        if (diffFromRequested <= 60) confidence = 0.9;
        alternative_times.push({
          date,
          start_time: gapStartStr,
          end_time: gapEndStr,
          confidence: Math.round(confidence * 100) / 100,
        });
      }

      // Next day fallback
      if (alternative_times.length === 0) {
        const nextDate = getNextDate(date);
        const [nextConflicts] = await db.execute(
          `SELECT booking_id FROM BOOKINGS
           WHERE resource_id = ? AND booking_date = ?
             AND status IN ('Approved', 'Pending')
             AND (start_time < ? AND end_time > ?)`,
          [resource_id, nextDate, end_time, start_time]
        );

        if (nextConflicts.length === 0) {
          alternative_times.push({
            date: nextDate,
            start_time,
            end_time,
            confidence: 0.5,
          });
        }
      }
    }

    // --- EQUIPMENT SUGGESTIONS ---
    if (equipment_id) {
      const [equipRows] = await db.execute(
        'SELECT type FROM EQUIPMENT WHERE equipment_id = ?',
        [equipment_id]
      );

      if (equipRows.length > 0) {
        const { type } = equipRows[0];

        const [candidates] = await db.execute(
          `SELECT * FROM EQUIPMENT
           WHERE type = ?
             AND equipment_id != ?
             AND status = 'Available'`,
          [type, equipment_id]
        );

        for (const candidate of candidates) {
          const [conflicts] = await db.execute(
            `SELECT lending_id FROM LENDING
             WHERE equipment_id = ? AND lending_date = ?
               AND status IN ('Approved', 'Pending')
               AND (start_time < ? AND end_time > ?)`,
            [candidate.equipment_id, date, end_time, start_time]
          );

          if (conflicts.length === 0) {
            alternative_resources.push({
              equipment_id: candidate.equipment_id,
              name: candidate.name,
              type: candidate.type,
              start_time,
              end_time,
              confidence: 0.9,
            });
          }
        }
      }

      // Alternative times for original equipment
      const [lendings] = await db.execute(
        `SELECT start_time, end_time FROM LENDING
         WHERE equipment_id = ? AND lending_date = ?
           AND status IN ('Approved', 'Pending')
         ORDER BY start_time ASC`,
        [equipment_id, date]
      );

      const searchStart = Math.max(0, requestedStart - 120);
      const searchEnd = Math.min(1440, requestedEnd + 120);
      const busy = lendings.map(b => ({ start: timeToMinutes(b.start_time), end: timeToMinutes(b.end_time) }));
      const gaps = findGaps(busy, searchStart, searchEnd, duration);

      for (const gap of gaps) {
        const gapStartStr = `${String(Math.floor(gap.start / 60)).padStart(2, '0')}:${String(gap.start % 60).padStart(2, '0')}`;
        const gapEndStr = `${String(Math.floor(gap.end / 60)).padStart(2, '0')}:${String(gap.end % 60).padStart(2, '0')}`;
        const diffFromRequested = Math.abs(gap.start - requestedStart);
        let confidence = 0.7;
        if (diffFromRequested <= 60) confidence = 0.9;
        alternative_times.push({
          date,
          start_time: gapStartStr,
          end_time: gapEndStr,
          confidence: Math.round(confidence * 100) / 100,
        });
      }
    }

    res.json({
      alternative_resources: alternative_resources.slice(0, 5),
      alternative_times: alternative_times.slice(0, 3),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to generate suggestions.' });
  }
};
