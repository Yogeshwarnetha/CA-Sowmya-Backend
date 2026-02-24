import { createAdminUser } from "../script"
import Admin from "./admin"
import Contactus from "./contactus";
import Insights from "./insights";





const isDev = true
const dbInit = async () => {

    await Admin.sync({ alter: isDev });
 
    await Contactus.sync({ alter: isDev });

    await Insights.sync({ alter: isDev });

    await createAdminUser()



}


export default dbInit