import express, { Request, Response } from "express";
import Contactus from "../models/contactus";

const ContactusRouter = express.Router();

ContactusRouter.post("/", async (req: Request, res: any) => {
  const { name, phone, service, message } = req.body;

  // Validate required fields
  if (!name) {
    return res.status(400).json({ message: "Name is required" });
  }
  if (!phone) {
    return res.status(400).json({ message: "Phone number is required" });
  }
  if (!service) {
    return res.status(400).json({ message: "Service selection is required" });
  }
  if (!message) {
    return res.status(400).json({ message: "Message is required" });
  }

  try {
    const newContact = await Contactus.create({
      name,
      phone,
      service,
      message,
    });

    res.status(201).json({
      message: "Contact form submitted successfully",
      contact: newContact,
    });
  } catch (error) {
    console.error("Error creating contact:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

ContactusRouter.get("/", async (_req: Request, res: Response) => {
  try {
    const contacts = await Contactus.findAll();
    res.status(200).json(contacts);
  } catch (error) {
    console.error("Error fetching contacts:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

ContactusRouter.get("/paginated", async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  const offset = (page - 1) * limit;

  try {
    const { count, rows } = await Contactus.findAndCountAll({
      offset,
      limit,
      order: [["id", "ASC"]],
    });

    res.status(200).json({
      total: count,
      page,
      pageSize: limit,
      contacts: rows,
    });
  } catch (error) {
    console.error("Error fetching paginated contacts:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

ContactusRouter.get("/:id", async (req: Request, res: any) => {
  const { id } = req.params;

  try {
    const contact = await Contactus.findByPk(id);
    if (!contact) {
      return res.status(404).json({ message: "Contact not found" });
    }
    res.status(200).json(contact);
  } catch (error) {
    console.error("Error fetching contact:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

ContactusRouter.delete("/:id", async (req: Request, res: any) => {
  const { id } = req.params;

  try {
    const contact = await Contactus.findByPk(id);
    if (!contact) {
      return res.status(404).json({ message: "Contact not found" });
    }

    await contact.destroy();
    res.status(200).json({ message: "Contact deleted successfully" });
  } catch (error) {
    console.error("Error deleting contact:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

export default ContactusRouter;
