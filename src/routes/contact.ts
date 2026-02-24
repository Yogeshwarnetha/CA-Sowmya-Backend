import express, { Request, Response } from "express";
import Contactus from "../models/contactus";
import adminAuthMiddleware from "../middleware/adminAuthMiddleware";
import { validateContactData } from "../middleware/adminValidationMiddleware";
import { logAdminAction } from "../middleware/auditLoggingMiddleware";

const ContactusRouter = express.Router();

// Public endpoint - Submit contact form (no authentication required)
ContactusRouter.post("/", validateContactData, async (req: Request, res: any) => {
  const { name, phone, service, message } = req.body;

  try {
    const newContact = await Contactus.create({
      name,
      phone,
      service,
      message,
    });

    res.status(201).json({
      success: true,
      message: "Contact form submitted successfully",
      code: "CONTACT_CREATED",
      data: {
        id: newContact.id,
        createdAt: newContact.createdAt,
      },
    });
  } catch (error: any) {
    console.error("Error creating contact:", error);
    res.status(500).json({
      success: false,
      message: "Failed to submit contact form",
      code: "CREATION_ERROR",
    });
  }
});

// Admin endpoint - Get all contacts (requires authentication)
ContactusRouter.get("/", adminAuthMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;

  try {
    const contacts = await Contactus.findAll({
      order: [["createdAt", "DESC"]],
    });

    logAdminAction(req, user.id, user.email, "Fetched all contacts", "success", {
      totalContacts: contacts.length,
    });

    res.status(200).json({
      success: true,
      code: "CONTACTS_FOUND",
      data: contacts,
      total: contacts.length,
    });
  } catch (error) {
    console.error("Error fetching contacts:", error);
    logAdminAction(req, user.id, user.email, "Failed to fetch contacts", "failure");

    res.status(500).json({
      success: false,
      message: "Failed to fetch contacts",
      code: "FETCH_ERROR",
    });
  }
});

// Admin endpoint - Get paginated contacts (requires authentication)
ContactusRouter.get("/paginated", adminAuthMiddleware, async (req: Request, res: Response) => {
  const user = (req as any).user;
  const page = Math.max(1, parseInt(req.query.page as string) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 10));
  const offset = (page - 1) * limit;

  try {
    const { count, rows } = await Contactus.findAndCountAll({
      offset,
      limit,
      order: [["createdAt", "DESC"]],
    });

    logAdminAction(req, user.id, user.email, "Fetched paginated contacts", "success", {
      page,
      limit,
      total: count,
    });

    res.status(200).json({
      success: true,
      code: "CONTACTS_FOUND",
      data: {
        contacts: rows,
        pagination: {
          total: count,
          page,
          pageSize: limit,
          totalPages: Math.ceil(count / limit),
        },
      },
    });
  } catch (error) {
    console.error("Error fetching paginated contacts:", error);
    logAdminAction(req, user.id, user.email, "Failed to fetch paginated contacts", "failure");

    res.status(500).json({
      success: false,
      message: "Failed to fetch contacts",
      code: "FETCH_ERROR",
    });
  }
});

// Admin endpoint - Get contact by ID (requires authentication)
ContactusRouter.get("/:id", adminAuthMiddleware, async (req: Request, res: any) => {
  const user = (req as any).user;
  const { id } = req.params;

  // Validate ID
  if (isNaN(parseInt(id))) {
    return res.status(400).json({
      success: false,
      message: "Invalid contact ID",
      code: "INVALID_ID",
    });
  }

  try {
    const contact = await Contactus.findByPk(id);
    if (!contact) {
      return res.status(404).json({
        success: false,
        message: "Contact not found",
        code: "NOT_FOUND",
      });
    }

    logAdminAction(req, user.id, user.email, `Retrieved contact ${id}`, "success");

    res.status(200).json({
      success: true,
      code: "CONTACT_FOUND",
      data: contact,
    });
  } catch (error) {
    console.error("Error fetching contact:", error);
    logAdminAction(req, user.id, user.email, `Failed to retrieve contact ${id}`, "failure");

    res.status(500).json({
      success: false,
      message: "Failed to fetch contact",
      code: "FETCH_ERROR",
    });
  }
});

// Admin endpoint - Delete contact (requires authentication)
ContactusRouter.delete("/:id", adminAuthMiddleware, async (req: Request, res: any) => {
  const user = (req as any).user;
  const { id } = req.params;

  // Validate ID
  if (isNaN(parseInt(id))) {
    return res.status(400).json({
      success: false,
      message: "Invalid contact ID",
      code: "INVALID_ID",
    });
  }

  try {
    const contact = await Contactus.findByPk(id);
    if (!contact) {
      return res.status(404).json({
        success: false,
        message: "Contact not found",
        code: "NOT_FOUND",
      });
    }

    await contact.destroy();

    logAdminAction(req, user.id, user.email, `Deleted contact ${id}`, "success", {
      contactName: contact.dataValues.name,
    });

    res.status(200).json({
      success: true,
      message: "Contact deleted successfully",
      code: "CONTACT_DELETED",
    });
  } catch (error) {
    console.error("Error deleting contact:", error);
    logAdminAction(req, user.id, user.email, `Failed to delete contact ${id}`, "failure");

    res.status(500).json({
      success: false,
      message: "Failed to delete contact",
      code: "DELETION_ERROR",
    });
  }
});

export default ContactusRouter;
