import { createAdminUser } from "../script"
import Admin from "./admin"
import { setupAssociations } from "./associations";
import Categories from "./categories";
import Contactus from "./contactus";
import Product from "./product";
import SubCategories from "./subcategories";
import QuoteRequest from "./quoterequest";




const isDev = true
const dbInit = async () => {

    await Admin.sync({ alter: isDev });
    await Categories.sync({ alter: isDev });
    await SubCategories.sync({ alter: isDev });
    await Contactus.sync({ alter: isDev });
    await Product.sync({ alter: isDev });
    await QuoteRequest.sync({ alter: isDev });

    await createAdminUser()

    setupAssociations();


}


export default dbInit