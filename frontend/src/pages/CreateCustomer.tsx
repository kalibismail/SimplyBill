import BusinessForm from "../components/ui/businessForm";
import Navbar from "../components/ui/navbar";

const CreateCustomer = () => {
  return (
    <>
      <Navbar />
      <BusinessForm formType="customer" />
    </>
  );
};

export default CreateCustomer;
