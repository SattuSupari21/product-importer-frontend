"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Upload } from "lucide-react";

type UploadStage = "idle" | "uploading" | "processing" | "success" | "failed";

export default function CSVUploader() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);

  const [uploadProgress, setUploadProgress] = useState({
    stage: "idle" as UploadStage,
    message: "",
    progress: 0, // percentage
  });

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFile(e.target.files?.[0] ?? null);
    if (e.target.files?.length) {
      handleUpload(e.target.files[0]);
    }
  };

  const handleUpload = async (file: File) => {
    setUploadProgress({
      stage: "uploading",
      message: "Uploading file...",
      progress: 10,
    });

    const formData = new FormData();
    formData.append("file", file);

    let res;
    try {
      res = await fetch("http://localhost:8000/upload", {
        method: "POST",
        body: formData,
      });
    } catch (err) {
      return setUploadProgress({
        stage: "failed",
        message: "Upload failed. Server unreachable.",
        progress: 0,
      });
    }

    const data = await res.json();

    if (!data.import_id) {
      return setUploadProgress({
        stage: "failed",
        message: "Backend rejected the file.",
        progress: 0,
      });
    }

    // Start WebSocket listener
    startWebSocket(data.import_id);
  };

  /** Connect to WebSocket for realtime status */
  const startWebSocket = (importId: number) => {
    setUploadProgress({
      stage: "processing",
      message: "Connecting to import stream...",
      progress: 20,
    });

    const ws = new WebSocket(`ws://localhost:8000/ws/imports/${importId}`);

    ws.onopen = () => {
      setUploadProgress((p) => ({
        ...p,
        message: "Processing...",
      }));
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (data.error) {
        setUploadProgress({
          stage: "failed",
          message: `Error: ${data.error}`,
          progress: 0,
        });
        return;
      }

      const { processed = 0, total_rows = 0, status } = data;

      const progress =
        total_rows > 0 ? Math.round((processed / total_rows) * 100) : 20;

      setUploadProgress({
        stage:
          status === "success"
            ? "success"
            : status === "failed"
              ? "failed"
              : "processing",
        message:
          status === "running"
            ? `Imported ${processed} / ${total_rows} rows...`
            : status === "success"
              ? "Import completed successfully! Please refresh the page"
              : status === "failed"
                ? `Import failed: ${data.error}`
                : "",
        progress: status === "success" ? 100 : progress,
      });
    };

    ws.onerror = () => {
      setUploadProgress({
        stage: "failed",
        message: "WebSocket connection error.",
        progress: 0,
      });
    };

    ws.onclose = () => {
      console.log("WebSocket closed");
    };
  };

  return (
    <Card className="p-6">
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold">Upload Products CSV</h3>
            <p className="text-sm text-muted-foreground">
              Expected columns: SKU, Name, Description
            </p>
          </div>

          <Button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadProgress.stage !== "idle"}
          >
            <Upload className="mr-2 h-4 w-4" />
            Select File
          </Button>
        </div>

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          className="hidden"
          onChange={handleFileSelect}
        />

        {/* Progress UI */}
        {uploadProgress.stage !== "idle" && (
          <div className="space-y-2">
            <Progress value={uploadProgress.progress} />
            <p className="text-sm text-muted-foreground">
              {uploadProgress.message}
            </p>
          </div>
        )}
      </div>
    </Card>
  );
}
