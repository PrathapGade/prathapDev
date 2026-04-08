'use client';

import { createContext, useContext } from 'react';

const ExpoverseSpatialContext = createContext(false);

export function useExpoverseSpatial() {
  return useContext(ExpoverseSpatialContext);
}

export function ExpoverseSpatialProvider({ children }: { children: React.ReactNode }) {
  return <ExpoverseSpatialContext.Provider value={true}>{children}</ExpoverseSpatialContext.Provider>;
}
