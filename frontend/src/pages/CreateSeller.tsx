import BusinessForm from "../components/ui/businessForm";
import Navbar from "../components/ui/navbar";

const CreateSeller = () => {
  return (
    <>
      <Navbar />
      <BusinessForm formType={"seller"} />
    </>
  );
};

export default CreateSeller;
