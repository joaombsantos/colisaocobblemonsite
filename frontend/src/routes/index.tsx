import { Routes, Route } from "react-router-dom";
import { Home } from "../pages/Home";
import { Store } from "../pages/Store";
import { Download } from "../pages/Download";
import { Tournaments } from "../pages/Tournaments";
import { Cart } from "../pages/Cart";
import { AdminLogin } from "@/pages/AdminLogin";
import { AdminDashboard } from "@/pages/AdminDashboard";
import { AdminProducts } from "@/pages/AdminProducts";
import { AdminPromotions } from "@/pages/AdminPromotions";
import { AdminSales } from "@/pages/AdminSales";
import { WikiPage } from "@/pages/WikiPage";
import { AdminWiki } from "@/pages/AdminWiki";

export function IndexRoutes() {
    return (
        <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/loja" element={<Store />} />
            <Route path="/download" element={<Download />} />
            <Route path="/tournaments" element={<Tournaments />} />
            <Route path="/wiki" element={<WikiPage />} />
            <Route path="/wiki/:slug" element={<WikiPage />} />
            <Route path="/carrinho" element={<Cart />} />

            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin/produtos" element={<AdminProducts />} />
            <Route path="/admin/promocoes" element={<AdminPromotions />} />
            <Route path="/admin/vendas" element={<AdminSales />} />
            <Route path="/admin/wiki" element={<AdminWiki />} />
        </Routes>
    )
}