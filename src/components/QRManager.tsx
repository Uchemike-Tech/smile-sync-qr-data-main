
import { useState, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { QrCode, FileText } from "lucide-react";
import QRScanner from "@/components/QRScanner";
import QRGenerator from "@/components/QRGenerator";

const QRManager = () => {
  return (
    <div className="space-y-6">
      <Tabs defaultValue="scan" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="scan" className="flex items-center space-x-2">
            <QrCode className="h-4 w-4" />
            <span>Scan QR Code</span>
          </TabsTrigger>
          <TabsTrigger value="generate" className="flex items-center space-x-2">
            <FileText className="h-4 w-4" />
            <span>Generate QR Code</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="scan" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <QrCode className="h-5 w-5 text-blue-600" />
                <span>QR Code Scanner</span>
              </CardTitle>
              <CardDescription>
                Scan a QR code to retrieve patient information
              </CardDescription>
            </CardHeader>
            <CardContent>
              <QRScanner />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="generate" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <FileText className="h-5 w-5 text-blue-600" />
                <span>QR Code Generator</span>
              </CardTitle>
              <CardDescription>
                Select a patient and generate their QR code
              </CardDescription>
            </CardHeader>
            <CardContent>
              <QRGenerator />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default QRManager;
