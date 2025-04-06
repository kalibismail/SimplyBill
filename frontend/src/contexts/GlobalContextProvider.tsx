// src/context/GlobalContext.tsx
import { useState, ReactNode } from "react";
import { GlobalContext } from "./GlobalContext";

// Define the shape of your context
type Seller = { id: number; name: string; abn: number; address: string };
type Customer = {
  id: number;
  name: string;
  abn?: number;
  address: string;
};
type Invoice = {
  invoice_id: number;
  seller_id: number;
  customer_id: number;
  products: Product[];
};

type Product = {
  description: string;
  rate: number;
  quantity: number;
};

export interface GlobalContextType {
  sellers: Seller[];
  setSellers: React.Dispatch<React.SetStateAction<Seller[]>>;
  customers: Customer[];
  setCustomers: React.Dispatch<React.SetStateAction<Customer[]>>;
  invoices: Invoice[];
  setInvoices: React.Dispatch<React.SetStateAction<Invoice[]>>;
  token: string;
  setToken: React.Dispatch<React.SetStateAction<string>>;
}

// Create context with default empty object (casted)

export const GlobalProvider = ({ children }: { children: ReactNode }) => {
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [token, setToken] = useState<string>("");

  return (
    <GlobalContext.Provider
      value={{
        sellers,
        setSellers,
        customers,
        setCustomers,
        invoices,
        setInvoices,
        token,
        setToken,
      }}
    >
      {children}
    </GlobalContext.Provider>
  );
};
