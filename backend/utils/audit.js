const crypto = require('crypto');
const db = require('../config/db');

function generateActionId() {
    return crypto.randomUUID();
}

async function logAudit({
    userId, username, role,
    tableName, recordId, actionType,
    fieldName = null, oldValue = null, newValue = null,
    actionId = null
}) {
    const query = `
        INSERT INTO AUDIT_LOG 
        (action_id, user_id, username, role, table_name, record_id, action_type, field_name, old_value, new_value)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    const values = [
        actionId || generateActionId(),
        userId,
        username,
        role,
        tableName,
        recordId,
        actionType,
        fieldName,
        oldValue ? (typeof oldValue === 'object' ? JSON.stringify(oldValue) : String(oldValue)) : null,
        newValue ? (typeof newValue === 'object' ? JSON.stringify(newValue) : String(newValue)) : null
    ];
    await db.execute(query, values);
    return actionId;
}

module.exports = { logAudit, generateActionId };
