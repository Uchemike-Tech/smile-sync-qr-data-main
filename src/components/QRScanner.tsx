
import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { PatientData } from "@/types/patient";
import { decodeQRData } from "@/utils/qrUtils";
import { getPatientById, savePatientData } from "@/utils/dataManager";
import { SwitchCamera, UserPlus, Camera, Upload, User, Phone, Mail, Calendar, MapPin } from "lucide-react";
import FileUpload from "@/components/FileUpload";
import Webcam from "react-webcam";
import jsQR from "jsqr";

const QRScanner = () => {
  const [isScanning, setIsScanning] = useState(false);
  const [scannedPatient, setScannedPatient] = useState<PatientData | null>(null);
  const [patientExists, setPatientExists] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState(false);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("environment");
  const [cameraReady, setCameraReady] = useState(false);
  const webcamRef = useRef<Webcam>(null);
  const scanIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    return () => {
      if (scanIntervalRef.current) {
        clearInterval(scanIntervalRef.current);
      }
    };
  }, []);

  const checkPatientExists = async (patient: PatientData): Promise<boolean> => {
    try {
      const existingPatient = await getPatientById(patient.id);
      return existingPatient !== null;
    } catch (error) {
      console.error("Error checking if patient exists:", error);
      return false;
    }
  };

  const handleSavePatient = async () => {
    if (!scannedPatient) return;

    setIsSaving(true);
    try {
      await savePatientData(scannedPatient);
      setPatientExists(true);
      toast({
        title: "✅ Patient Saved Successfully!",
        description: `${scannedPatient.firstName} ${scannedPatient.lastName} has been added to the database.`,
      });
    } catch (error) {
      console.error("Error saving patient:", error);
      toast({
        title: "❌ Error Saving Patient",
        description: "Failed to save patient to database. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  const switchCamera = () => {
    setCameraReady(false);
    setFacingMode(prev => prev === "user" ? "environment" : "user");
  };

  const handlePatientDetected = async (patientData: PatientData) => {
    const exists = await checkPatientExists(patientData);
    
    setScannedPatient(patientData);
    setPatientExists(exists);
    setIsScanning(false);
    
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }

    // Show success message with patient name
    toast({
      title: "✅ Patient Found!",
      description: `${patientData.firstName} ${patientData.lastName} - Details loaded successfully`,
    });
  };

  const handleQRDetected = async (data: string) => {
    try {
      console.log("🔍 Processing QR data:", data);
      const patientData = await decodeQRData(data);
      console.log("✅ Successfully decoded patient data:", patientData);
      await handlePatientDetected(patientData);
    } catch (error) {
      console.error("❌ Error decoding QR data:", error);
      toast({
        title: "❌ Invalid QR Code",
        description: "This QR code does not contain valid patient data",
        variant: "destructive"
      });
    }
  };

  const enhancedQRDetection = (imageData: ImageData) => {
    const strategies = [
      () => jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: "attemptBoth",
      }),
      () => jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: "onlyInvert",
      }),
      () => jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: "dontInvert",
      }),
    ];

    for (const strategy of strategies) {
      try {
        const result = strategy();
        if (result && result.data) {
          return result;
        }
      } catch (error) {
        console.log("QR detection strategy failed:", error);
      }
    }
    return null;
  };

  const captureAndScan = () => {
    if (!webcamRef.current || !isScanning || !cameraReady) return;

    try {
      const imageSrc = webcamRef.current.getScreenshot({
        width: 1024,
        height: 768
      });
      
      if (!imageSrc) return;

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();

      img.onload = () => {
        try {
          canvas.width = img.width;
          canvas.height = img.height;
          
          if (ctx) {
            ctx.drawImage(img, 0, 0);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = enhancedQRDetection(imageData);
            
            if (code && code.data) {
              console.log("✅ QR Code detected:", code.data);
              handleQRDetected(code.data);
            }
          }
        } catch (error) {
          console.error("Error processing camera image:", error);
        }
      };
      
      img.src = imageSrc;
    } catch (error) {
      console.error("Error capturing camera screenshot:", error);
    }
  };

  const startScanning = () => {
    console.log("🎥 Starting QR scan...");
    setIsScanning(true);
    setScannedPatient(null);
    setPatientExists(false);
    
    if (cameraReady) {
      if (scanIntervalRef.current) {
        clearInterval(scanIntervalRef.current);
      }
      
      scanIntervalRef.current = setInterval(() => {
        captureAndScan();
      }, 300);

      setTimeout(() => {
        if (scanIntervalRef.current) {
          clearInterval(scanIntervalRef.current);
          scanIntervalRef.current = null;
        }
        if (isScanning) {
          setIsScanning(false);
          toast({
            title: "Scanning Timeout",
            description: "Scanning stopped after 60 seconds. Please try again.",
            variant: "destructive"
          });
        }
      }, 60000);
    }
  };

  const stopScanning = () => {
    console.log("⏹️ Stopping QR scan...");
    setIsScanning(false);
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }
  };

  const handleCameraReady = () => {
    console.log("📷 Camera is ready!");
    setCameraReady(true);
    if (isScanning) {
      startScanning();
    }
  };

  const handleCameraError = (error: string | DOMException) => {
    console.error("📷 Camera error:", error);
    setCameraReady(false);
    toast({
      title: "Camera Error",
      description: "Unable to access camera. Please check permissions and try again.",
      variant: "destructive"
    });
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="camera" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="camera" className="flex items-center space-x-2">
            <Camera className="h-4 w-4" />
            <span>Camera Scan</span>
          </TabsTrigger>
          <TabsTrigger value="upload" className="flex items-center space-x-2">
            <Upload className="h-4 w-4" />
            <span>Upload Image</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="camera" className="space-y-4">
          <div className="flex justify-center">
            <Button
              onClick={() => {
                if (cameraReady) {
                  startScanning();
                } else {
                  setIsScanning(true);
                }
              }}
              size="lg"
              className="w-full max-w-md"
            >
              <Camera className="h-5 w-5 mr-2" />
              {isScanning ? "Scanning QR Code..." : "Start QR Scan"}
            </Button>
          </div>

          {isScanning && (
            <Card>
              <CardContent className="pt-4">
                <div className="flex flex-col items-center space-y-4">
                  <div className="relative">
                    <Webcam
                      ref={webcamRef}
                      videoConstraints={{
                        facingMode: facingMode,
                        width: { ideal: 1024 },
                        height: { ideal: 768 }
                      }}
                      className="rounded-lg max-w-full h-64 object-cover"
                      onUserMedia={handleCameraReady}
                      onUserMediaError={handleCameraError}
                    />
                    
                    <div className="absolute inset-0 border-2 border-blue-500 rounded-lg pointer-events-none">
                      <div className="absolute top-2 left-2 w-6 h-6 border-t-4 border-l-4 border-blue-500"></div>
                      <div className="absolute top-2 right-2 w-6 h-6 border-t-4 border-r-4 border-blue-500"></div>
                      <div className="absolute bottom-2 left-2 w-6 h-6 border-b-4 border-l-4 border-blue-500"></div>
                      <div className="absolute bottom-2 right-2 w-6 h-6 border-b-4 border-r-4 border-blue-500"></div>
                      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-32 h-0.5 bg-red-500 animate-pulse"></div>
                    </div>
                    
                    <div className="absolute top-2 left-1/2 transform -translate-x-1/2 flex items-center gap-2">
                      <Button
                        onClick={switchCamera}
                        variant="outline"
                        size="sm"
                        className="bg-white/90 hover:bg-white"
                      >
                        <SwitchCamera className="h-4 w-4 mr-1" />
                        {facingMode === "environment" ? "Back" : "Front"}
                      </Button>
                      
                      <div className={`px-2 py-1 rounded text-xs font-medium ${
                        cameraReady ? 'bg-green-500 text-white' : 'bg-yellow-500 text-white'
                      }`}>
                        {cameraReady ? '📷 Ready' : '📷 Loading...'}
                      </div>
                    </div>
                  </div>
                  
                  <div className="text-center space-y-2">
                    <p className="text-sm text-gray-600">
                      {cameraReady 
                        ? "📱 Hold your phone steady and center the QR code in the frame" 
                        : "⏳ Waiting for camera to load..."
                      }
                    </p>
                    <p className="text-xs text-gray-500">
                      Enhanced detection works with blurry QR codes
                    </p>
                  </div>
                  
                  <Button onClick={stopScanning} variant="outline" className="px-6">
                    Stop Scanning
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="upload" className="space-y-4">
          <FileUpload onPatientDetected={handlePatientDetected} />
        </TabsContent>
      </Tabs>

      {scannedPatient && (
        <Card className="border-green-200 bg-green-50">
          <CardContent className="pt-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-green-800 flex items-center">
                  <User className="h-5 w-5 mr-2" />
                  Patient Details
                </h3>
                <div className="flex items-center gap-2">
                  <Badge className="bg-green-600">
                    ✅ QR Code Scanned
                  </Badge>
                  <Badge className={patientExists ? "bg-blue-600" : "bg-orange-600"}>
                    {patientExists ? "📁 In Database" : "📋 New Patient"}
                  </Badge>
                </div>
              </div>

              {!patientExists && (
                <div className="p-3 bg-orange-100 border border-orange-300 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-orange-800 mb-1">📋 New Patient Record</p>
                      <p className="text-sm text-orange-700">This patient is not in your database. Save to add them.</p>
                    </div>
                    <Button
                      onClick={handleSavePatient}
                      disabled={isSaving}
                      size="sm"
                      className="bg-orange-600 hover:bg-orange-700 text-white ml-4"
                    >
                      <UserPlus className="h-4 w-4 mr-1" />
                      {isSaving ? "Saving..." : "Save Patient"}
                    </Button>
                  </div>
                </div>
              )}
              
              <div className="bg-white p-4 rounded-lg border border-green-200">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <User className="h-4 w-4 text-gray-500" />
                      <div>
                        <p className="text-sm text-gray-500">Full Name</p>
                        <p className="font-medium">{scannedPatient.firstName} {scannedPatient.lastName}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Phone className="h-4 w-4 text-gray-500" />
                      <div>
                        <p className="text-sm text-gray-500">Phone</p>
                        <p className="font-medium">{scannedPatient.phone || "Not provided"}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Mail className="h-4 w-4 text-gray-500" />
                      <div>
                        <p className="text-sm text-gray-500">Email</p>
                        <p className="font-medium">{scannedPatient.email || "Not provided"}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <Calendar className="h-4 w-4 text-gray-500" />
                      <div>
                        <p className="text-sm text-gray-500">Date of Birth</p>
                        <p className="font-medium">{scannedPatient.dateOfBirth || "Not provided"}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <User className="h-4 w-4 text-gray-500" />
                      <div>
                        <p className="text-sm text-gray-500">Gender</p>
                        <p className="font-medium">{scannedPatient.gender || "Not specified"}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <MapPin className="h-4 w-4 text-gray-500" />
                      <div>
                        <p className="text-sm text-gray-500">Address</p>
                        <p className="font-medium">{scannedPatient.address || "Not provided"}</p>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Emergency Contact</p>
                      <p className="font-medium">{scannedPatient.emergencyContact || "Not provided"}</p>
                      <p className="text-sm text-gray-600">{scannedPatient.emergencyPhone || ""}</p>
                    </div>
                    
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Insurance</p>
                      <p className="font-medium">{scannedPatient.insurance || "Not provided"}</p>
                    </div>
                  </div>
                </div>
                
                {scannedPatient.allergies && scannedPatient.allergies !== "None" && (
                  <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-sm">
                      <span className="font-medium text-red-700">⚠️ Allergies:</span> {scannedPatient.allergies}
                    </p>
                  </div>
                )}
                
                {scannedPatient.medicalHistory && scannedPatient.medicalHistory !== "None" && (
                  <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm">
                      <span className="font-medium text-blue-700">Medical History:</span> {scannedPatient.medicalHistory}
                    </p>
                  </div>
                )}
              </div>
              
              <div className="flex justify-center">
                <Button 
                  onClick={() => {
                    setScannedPatient(null);
                    setPatientExists(false);
                  }}
                  variant="outline"
                  className="px-6"
                >
                  Scan Another QR Code
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default QRScanner;
