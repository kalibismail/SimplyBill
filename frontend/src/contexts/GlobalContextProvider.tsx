// src/context/GlobalContext.tsx
import { useState, ReactNode, useEffect } from "react";
import { GlobalContext } from "./GlobalContext";
import axios from "axios";

// Define the shape of your context
export interface Seller {
  id: number;
  name: string;
  abn: number;
  address: string;
}
export interface Customer {
  id: number;
  name: string;
  abn?: number;
  address: string;
}
export interface Invoice {
  invoice_id: number;
  seller_id: number;
  customer_id: number;
  products: Product[];
}

export interface Product {
  description: string;
  rate: number;
  quantity: number;
}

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
  useEffect(() => {
    const getAll = async (type: string) => {
      try {
        const response = await axios.get(`/api/${type}/all`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (response.status !== 200) {
          console.error(`Failed to fetch ${type}:`, response.data);
          return;
        }
        if (type === "sellers") {
          const sortedSellers = response.data.sort((s1: Seller, s2: Seller) =>
            s1.name.localeCompare(s2.name)
          );
          setSellers(sortedSellers);
        } else if (type === "customers") {
          const sortedCustomers = response.data.sort(
            (c1: Customer, c2: Customer) => c1.name.localeCompare(c2.name)
          );
          setCustomers(sortedCustomers);
        } else if (type === "invoices") {
          setInvoices(
            response.data.map(
              (i: {
                invoice_id: number;
                customerDetails: { id: number };
                sellerDetails: { id: number };
                products: Product;
              }) => ({
                invoice_id: i.invoice_id,
                customer_id: i.customerDetails.id,
                seller_id: i.sellerDetails.id,
                products: i.products,
              })
            )
          );
        }
      } catch (error) {
        console.error(`Error fetching ${type}:`, error);
      }
    };
    if (token) {
      getAll("sellers");
      getAll("customers");
      getAll("invoices");
    }
  }, [token]);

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
