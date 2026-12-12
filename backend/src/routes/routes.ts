import { Router } from "express";
import { createProductSchema, updateProductSchema } from "../schemas/productSchema";
import { ProductController } from "../controllers/ProductController";
import { validateSchema } from "../middlewares/validateResource";
import { UserController } from "../controllers/UserController";
import { verifyUserSchema, signupSchema, loginSchema, updateUserSchema } from "../schemas/userSchema";
import { getCartSchema, addItemSchema, updateItemQuantitySchema, removeItemSchema, clearCartSchema } from "../schemas/cartSchema";
import { createPixPaymentSchema, createCardPaymentSchema } from "../schemas/paymentSchema"; // <-- Importe os schemas
import { CartController } from "../controllers/CartController";
import { PaymentController } from "../controllers/PaymentController";
import { verifyApiKey } from "../middlewares/verifyApiKey";
import { DeliveryController } from "../controllers/DeliveryController";
import { PromotionController } from "../controllers/PromotionController";
import { promotionSchema } from "../schemas/promotionSchema";
import { verifyJwt } from "../middlewares/verifyJwt";
import { OrderController } from "../controllers/OrderController";
import { WikiController } from "../controllers/WikiController";
import { wikiImageUpload } from "../config/wikiUpload";
import { productImageUpload } from "../config/productUpload";

const router: Router = Router();

// User routes (Players)
router.post('/api/users/verify', validateSchema(verifyUserSchema), UserController.verifyNick);

// Admin / Auth routes (Painel)
router.post('/api/users/login', validateSchema(loginSchema), UserController.login);
router.post('/api/users/signup'/* , verifyJwt */, verifyApiKey,validateSchema(signupSchema), UserController.signUp);
router.get('/api/users', verifyJwt, UserController.getAllUsers);
router.get('/api/users/:id', verifyJwt, UserController.getUser);
router.put('/api/users/:id', verifyJwt, verifyApiKey,validateSchema(updateUserSchema), UserController.updateUser);
router.delete('/api/users/me', verifyJwt, verifyApiKey,UserController.deleteOwnUser);
router.delete('/api/users/:id', verifyJwt, verifyApiKey,UserController.deleteUser);

// Product routes
router.get('/api/products/media', verifyJwt, ProductController.listMedia);
router.post(
    '/api/products/media',
    verifyJwt,
    productImageUpload.single('image'),
    ProductController.uploadMedia
);
router.post('/api/products', verifyJwt, validateSchema(createProductSchema), ProductController.createProduct);
router.get('/api/products', ProductController.getAllProducts);
router.get('/api/products/:id', ProductController.getProductById);
router.get('/api/products/category/:category', ProductController.getProductsByCategory);
router.put('/api/products/:id', verifyJwt, validateSchema(updateProductSchema), ProductController.updateProduct);
router.delete('/api/products/:id', verifyJwt, ProductController.deleteProduct);

// Cart routes
router.get("/api/cart/:nick", validateSchema(getCartSchema), CartController.getCart);
router.post("/api/cart/add", validateSchema(addItemSchema), CartController.addItem);
router.put("/api/cart/update-item", validateSchema(updateItemQuantitySchema), CartController.updateItemQuantity);
router.delete("/api/cart/remove-item", validateSchema(removeItemSchema), CartController.removeItem);
router.delete("/api/cart/clear/:nick", validateSchema(clearCartSchema), CartController.clearCart);

// Payment
router.post("/api/webhooks/payment", PaymentController.handleWebhook);
router.post("/api/checkout/pix", validateSchema(createPixPaymentSchema), PaymentController.createPixPayment);
router.post("/api/checkout/card", validateSchema(createCardPaymentSchema), PaymentController.createCardPreference);

// Commands
router.get("/api/commands", verifyApiKey, DeliveryController.getPendingCommands);
router.get("/api/commands/bulk", DeliveryController.getBulkPendingCommands);
router.post("/api/commands/confirm", verifyApiKey, DeliveryController.completeDelivery);

// Promotions
router.post('/api/promotion', validateSchema(promotionSchema), verifyJwt, PromotionController.createPromotion);
router.delete('/api/promotion/:identifier', verifyJwt, PromotionController.deletePromotion);
router.get('/api/promotions/active', PromotionController.getActivePromotions);

// Orders
router.get('/api/orders', verifyJwt, OrderController.getAllOrders);
router.get('/api/orders/revenue', verifyJwt, OrderController.getMonthlyRevenue);
router.get('/api/orders/category-sales', verifyJwt, OrderController.getSalesByCategory);
router.get('/api/orders/product-sales', verifyJwt, OrderController.getSalesByProduct);
router.get('/api/orders/top-buyers', OrderController.getTopBuyers);

// Wiki
router.get("/api/wiki/tree", WikiController.getTree);
router.get("/api/wiki/most-viewed", WikiController.getMostViewed);
router.get("/api/wiki/media", WikiController.listMedia);
router.post(
    "/api/wiki/media/:topicId",
    verifyJwt,
    wikiImageUpload.single("image"),
    WikiController.uploadMedia
);
router.get("/api/wiki/:slug", WikiController.getBySlug);
router.post("/api/wiki", verifyJwt, WikiController.create);
router.patch("/api/wiki/:id", verifyJwt, WikiController.update);
router.delete("/api/wiki/:id", verifyJwt, WikiController.remove);

export default router;