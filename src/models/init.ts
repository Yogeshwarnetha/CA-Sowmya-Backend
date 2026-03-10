import { createAdminUser } from "../script"
import Admin from "./admin"
import Contactus from "./contactus";
import Insights from "./insights";
import About from "./about";
import CompanyCompliance from "./companyCompliance";
import ServiceContent from "./serviceContent";





const isDev = true
const dbInit = async () => {

    await Admin.sync({ alter: isDev });
 
    await Contactus.sync({ alter: isDev });

    await Insights.sync({ alter: isDev });

    await About.sync({ alter: isDev });

    await CompanyCompliance.sync({ alter: isDev });

    await ServiceContent.sync({ alter: isDev });

    await createAdminUser()



}


export default dbInit