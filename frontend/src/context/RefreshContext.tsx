import React, { createContext, useContext, useState, useCallback } from 'react';

interface RefreshContextType {
  resourceKey: number;
  equipmentKey: number;
  userRequestsKey: number;
  adminRefreshKey: number;
  refreshResources: () => void;
  refreshEquipment: () => void;
  refreshUserRequests: () => void;
  refreshAdmin: () => void;
}

const RefreshContext = createContext<RefreshContextType>({
  resourceKey: 0,
  equipmentKey: 0,
  userRequestsKey: 0,
  adminRefreshKey: 0,
  refreshResources: () => {},
  refreshEquipment: () => {},
  refreshUserRequests: () => {},
  refreshAdmin: () => {},
});

export const RefreshProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [resourceKey, setResourceKey] = useState(0);
  const [equipmentKey, setEquipmentKey] = useState(0);
  const [userRequestsKey, setUserRequestsKey] = useState(0);
  const [adminRefreshKey, setAdminRefreshKey] = useState(0);

  const refreshResources = useCallback(() => setResourceKey(k => k + 1), []);
  const refreshEquipment = useCallback(() => setEquipmentKey(k => k + 1), []);
  const refreshUserRequests = useCallback(() => setUserRequestsKey(k => k + 1), []);
  const refreshAdmin = useCallback(() => setAdminRefreshKey(k => k + 1), []);

  return (
    <RefreshContext.Provider value={{ resourceKey, equipmentKey, userRequestsKey, adminRefreshKey, refreshResources, refreshEquipment, refreshUserRequests, refreshAdmin }}>
      {children}
    </RefreshContext.Provider>
  );
};

export const useRefresh = () => useContext(RefreshContext);
