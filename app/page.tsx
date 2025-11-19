"use client";

import { useEffect, useState } from "react";
import CSVUploader from "@/components/CSVUploader";
import { ProductList } from "@/components/ProductList";
import { Package } from "lucide-react";

export default function Index() {
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    try {
      async function fetchData() {
        const res = await fetch("http://localhost:8000/products");
        const result = await res.json();
        setIsInitialized(true);
      }
      fetchData();
    } catch (error) {
      console.log("Error : " + error);
    }
  }, []);

  if (!isInitialized) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground animate-pulse" />
          <p className="text-muted-foreground">Initializing database...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto py-8 px-4">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Product Management</h1>
          <p className="text-muted-foreground">
            Import, manage, and organize your product catalog
          </p>
        </div>

        <div className="space-y-6">
          <CSVUploader onComplete={() => setRefreshTrigger((t) => t + 1)} />
          <ProductList refreshTrigger={refreshTrigger} />
        </div>
      </div>
    </div>
  );
}
