import { createContext, useContext } from "react";
import { GlobalContextType } from "./GlobalContextProvider";

// Custom hook to use the context
export const GlobalContext = createContext<GlobalContextType | undefined>(
  undefined
);

export const useGlobalContext = (): GlobalContextType => {
  const context = useContext(GlobalContext);
  if (!context) {
    throw new Error("useGlobalContext must be used within an AppProvider");
  }
  return context;
};
