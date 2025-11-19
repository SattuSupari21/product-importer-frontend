"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";

import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

import { Pencil, Trash2, Search } from "lucide-react";
import { toast } from "sonner";
import { ProductDialog } from "./ProductDialog";

interface ProductListProps {
  refreshTrigger: number;
}

type Product = {
  id: string;
  sku: string;
  name: string;
  description: string;
  active: boolean;
};

export function ProductList({ refreshTrigger }: ProductListProps) {
  const itemsPerPage = 10;
  const [products, setProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [showBulkDelete, setShowBulkDelete] = useState(false);
  const [loading, setLoading] = useState(false);

  const loadProducts = async (page = 1, search = "") => {
    try {
      setLoading(true);

      const offset = (page - 1) * itemsPerPage;
      const queryParams = new URLSearchParams({
        limit: itemsPerPage.toString(),
        offset: offset.toString(),
      });

      if (search.trim() !== "") {
        queryParams.append("q", search);
      }

      const res = await fetch(
        `http://localhost:8000/products?${queryParams.toString()}`,
      );
      const data = await res.json();

      setProducts(data);
      setCurrentPage(page);
    } catch (error) {
      toast("Error", {
        description: "Failed to load products",
      });
    }

    setLoading(false);
  };

  // Initial + refresh load
  useEffect(() => {
    loadProducts(1, searchTerm);
  }, [refreshTrigger]);

  // Search debounce
  useEffect(() => {
    const delay = setTimeout(() => {
      loadProducts(1, searchTerm);
    }, 400);
    return () => clearTimeout(delay);
  }, [searchTerm]);

  const handleDelete = async (product: Product) => {
    try {
      await fetch(`http://localhost:8000/products/${product.id}`, {
        method: "DELETE",
      });

      toast("Success", {
        description: "Product deleted successfully",
      });

      loadProducts(currentPage, searchTerm);
    } catch (error) {
      toast("Error", {
        description: "Failed to delete product",
      });
    }

    setDeletingProduct(null);
  };

  const handleBulkDelete = async () => {
    try {
      await fetch(`http://localhost:8000/products/bulk-delete?confirm=true`, {
        method: "POST",
      });

      toast("Success", {
        description: "All products deleted successfully",
      });

      loadProducts(1, searchTerm);
    } catch (error) {
      toast("Error", {
        description: "Failed to delete all products",
      });
    }

    setShowBulkDelete(false);
  };

  const isLastPage = products.length < itemsPerPage;

  return (
    <div className="space-y-4">
      <Card className="p-6">
        {/* Search + Bulk Delete */}
        <div className="flex items-center justify-between gap-4 mb-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by SKU, name, or description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          <div className="flex gap-2">
            <ProductDialog onSave={loadProducts} />
            <Button
              variant="destructive"
              onClick={() => setShowBulkDelete(true)}
              disabled={products.length === 0}
            >
              Delete All
            </Button>
          </div>
        </div>

        {/* Products Table */}
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>SKU</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8">
                    Loading...
                  </TableCell>
                </TableRow>
              ) : products.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="text-center py-8 text-muted-foreground"
                  >
                    No products found
                  </TableCell>
                </TableRow>
              ) : (
                products.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell>{product.sku}</TableCell>
                    <TableCell>{product.name}</TableCell>
                    <TableCell className="max-w-xs truncate">
                      {product.description}
                    </TableCell>
                    <TableCell>
                      <Badge variant={product.active ? "default" : "secondary"}>
                        {product.active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingProduct(product)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeletingProduct(product)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        <Pagination className="mt-4">
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                onClick={() => loadProducts(currentPage - 1, searchTerm)}
                className={
                  currentPage === 1
                    ? "pointer-events-none opacity-50"
                    : "cursor-pointer"
                }
              />
            </PaginationItem>

            {/* Current Page */}
            <PaginationItem>
              <PaginationLink isActive>{currentPage}</PaginationLink>
            </PaginationItem>

            {/* Next Page */}
            <PaginationItem>
              <PaginationNext
                onClick={() =>
                  !isLastPage && loadProducts(currentPage + 1, searchTerm)
                }
                className={
                  isLastPage
                    ? "pointer-events-none opacity-50"
                    : "cursor-pointer"
                }
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </Card>

      {editingProduct && (
        <ProductDialog
          product={editingProduct}
          onSave={loadProducts}
          onClose={() => setEditingProduct(null)}
        />
      )}

      {/* Delete Confirmation */}
      <AlertDialog
        open={!!deletingProduct}
        onOpenChange={() => setDeletingProduct(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Product</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete “{deletingProduct?.name}”? This
              action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deletingProduct && handleDelete(deletingProduct)}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk Delete */}
      <AlertDialog open={showBulkDelete} onOpenChange={setShowBulkDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete All Products</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete ALL products? This action cannot
              be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBulkDelete}
              className="bg-destructive text-destructive-foreground"
            >
              Delete All
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
