import axios from "axios";
import { Button } from "../components/ui/button";
import Navbar from "../components/ui/navbar";
import { useGlobalContext } from "../contexts/GlobalContext";

interface DownloadButtonProps {
  invoiceId: number;
}

const Dashboard = () => {
  const { sellers, customers, invoices, token } = useGlobalContext();

  const handleDownload = async ({ invoiceId }: DownloadButtonProps) => {
    try {
      const response = await axios.get(
        `http://localhost:3000/invoices/${invoiceId}/generate/`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      const url = window.URL.createObjectURL(
        new Blob([response.data.invoiceUBLString])
      );
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "UBL.txt");
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Download failed:", error);
    }
  };

  return (
    <>
      <Navbar />
      <h2>Sellers</h2>
      {sellers.map((seller) => (
        <div
          key={seller?.id}
        >{`id: ${seller?.id} (Name: ${seller?.name} ABN: ${seller?.abn}, Address: ${seller?.address})`}</div>
      ))}
      <h2>Customers</h2>
      {customers.map((customer) => (
        <div key={customer?.id}>{`id: ${customer?.id} (Name: ${customer?.name}${
          customer?.abn ? `ABN: ${customer?.abn}` : ""
        }, Address: ${customer?.address})`}</div>
      ))}
      <h2>Invoices</h2>
      {invoices.map((invoice) => (
        <div key={invoice?.invoice_id}>
          {`id: ${invoice?.invoice_id} (Seller: ${invoice?.seller_id}, Customer: ${invoice?.customer_id})`}{" "}
          <Button
            onClick={() => handleDownload({ invoiceId: invoice.invoice_id })}
          >
            Generate
          </Button>
          <br />
          {invoice.products.map((p) => (
            <>
              <div style={{ marginLeft: "2rem" }}>
                {`description: ${p.description}, rate: ${p.rate}, quantity: ${p.quantity}`}
              </div>
              <br />
            </>
          ))}
        </div>
      ))}
    </>
  );
};

export default Dashboard;
