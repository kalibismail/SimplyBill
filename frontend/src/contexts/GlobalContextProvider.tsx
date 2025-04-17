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
  isLoading: boolean;
}

// Create context with default empty object (casted)

export const GlobalProvider = ({ children }: { children: ReactNode }) => {
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [token, setToken] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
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
          return null;
        }
        if (type === "sellers") {
          const sortedSellers = response.data.sort((s1: Seller, s2: Seller) =>
            s1.name.localeCompare(s2.name)
          );
          return sortedSellers;
        } else if (type === "customers") {
          const sortedCustomers = response.data.sort(
            (c1: Customer, c2: Customer) => c1.name.localeCompare(c2.name)
          );
          return sortedCustomers;
        } else if (type === "invoices") {
          return response.data.map(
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
          );
        }
      } catch (error) {
        console.error(`Error fetching ${type}:`, error);
        return null;
      }
    };

    const fetchData = async () => {
      if (!token) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);

      try {
        const [sellersData, customersData, invoicesData] = await Promise.all([
          getAll("sellers"),
          getAll("customers"),
          getAll("invoices"),
        ]);

        if (sellersData) setSellers(sellersData);
        if (customersData) setCustomers(customersData);
        if (invoicesData) setInvoices(invoicesData);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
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
        isLoading,
      }}
    >
      {children}
    </GlobalContext.Provider>
  );
};
