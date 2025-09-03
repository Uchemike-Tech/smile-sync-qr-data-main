
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { PatientData } from "@/types/patient";
import { getAllPatients } from "@/utils/dataManager";
import QRCode from "qrcode";

const QRGenerator = () => {
  const [patients, setPatients] = useState<PatientData[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<PatientData | null>(null);
  const [qrCodeDataURL, setQrCodeDataURL] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadPatients();
  }, []);

  const loadPatients = async () => {
    try {
      const patientData = await getAllPatients();
      setPatients(patientData);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load patient data",
        variant: "destructive"
      });
    }
  };

  const handlePatientSelect = (patientId: string) => {
    const patient = patients.find(p => p.id === patientId);
    if (patient) {
      setSelectedPatient(patient);
      setQrCodeDataURL("");
    }
  };

  const generateSimpleQRCode = async (patient: PatientData): Promise<string> => {
    // Create a simple, compact data structure for better QR code detection
    const qrData = {
      type: 'patient',
      id: patient.id,
      fullName: patient.fullName,
      firstName: patient.firstName,
      lastName: patient.lastName,
      dateOfBirth: patient.dateOfBirth,
      gender: patient.gender,
      contactOrder: patient.contactOrder,
      phone: patient.phone,
      email: patient.email,
      address: patient.address,
      passportImageUrl: patient.passportImageUrl,
      emergencyContact: patient.emergencyContact,
      emergencyContactName: patient.emergencyContactName,
      emergencyPhone: patient.emergencyPhone,
      medicalInformation: patient.medicalInformation,
      medicalHistory: patient.medicalHistory,
      allergies: patient.allergies,
      insurance: patient.insurance,
      dentalTechnologistName: patient.dentalTechnologistName,
      dentalTechnologistPosition: patient.dentalTechnologistPosition,
      dentalTechnologistContact: patient.dentalTechnologistContact,
      hospitalClinicName: patient.hospitalClinicName,
      createdAt: patient.createdAt,
      lastVisit: patient.lastVisit
    };

    const qrString = JSON.stringify(qrData);
    
    // Generate QR code with optimized settings for better detection
    const qrCodeDataURL = await QRCode.toDataURL(qrString, {
      errorCorrectionLevel: 'M', // Medium error correction for balance
      type: 'image/png',
      quality: 0.92,
      margin: 2, // Adequate margin for better detection
      color: {
        dark: '#000000', // Pure black for contrast
        light: '#FFFFFF' // Pure white background
      },
      width: 300, // Optimal size for scanning
      rendererOpts: {
        quality: 0.95
      }
    });

    return qrCodeDataURL;
  };

  const handleGenerateQR = async () => {
    if (!selectedPatient) return;

    try {
      setLoading(true);
      console.log("Generating simple QR code for patient:", selectedPatient);
      
      const qrDataURL = await generateSimpleQRCode(selectedPatient);
      setQrCodeDataURL(qrDataURL);
      
      toast({
        title: "Success!",
        description: "QR code generated successfully with enhanced detection features",
      });
    } catch (error) {
      console.error("Error generating QR code:", error);
      toast({
        title: "Error",
        description: "Failed to generate QR code",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadQR = () => {
    if (!qrCodeDataURL || !selectedPatient) return;

    const link = document.createElement('a');
    const filename = `${selectedPatient.firstName}_${selectedPatient.lastName}_QR.png`;
    
    link.download = filename;
    link.href = qrCodeDataURL;
    link.click();
    
    toast({
      title: "Downloaded!",
      description: `QR code image has been downloaded as ${filename}`,
    });
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Select Patient
          </label>
          <Select onValueChange={handlePatientSelect}>
            <SelectTrigger>
              <SelectValue placeholder="Choose a patient to generate QR code" />
            </SelectTrigger>
            <SelectContent>
              {patients.map((patient) => (
                <SelectItem key={patient.id} value={patient.id}>
                  {patient.firstName} {patient.lastName} - {patient.phone}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {selectedPatient && (
          <Card className="border-blue-200 bg-blue-50">
            <CardContent className="pt-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-blue-800">Selected Patient</h3>
                  <Badge variant="outline">ID: {selectedPatient.id}</Badge>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                  <p><span className="font-medium">Name:</span> {selectedPatient.firstName} {selectedPatient.lastName}</p>
                  <p><span className="font-medium">Phone:</span> {selectedPatient.phone}</p>
                  <p><span className="font-medium">Email:</span> {selectedPatient.email || "Not provided"}</p>
                  <p><span className="font-medium">DOB:</span> {selectedPatient.dateOfBirth || "Not provided"}</p>
                </div>

                <Button
                  onClick={handleGenerateQR}
                  disabled={loading}
                  className="w-full"
                >
                  {loading ? "Generating..." : "Generate QR Code"}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {qrCodeDataURL && (
          <Card className="border-green-200 bg-green-50">
            <CardContent className="pt-4">
              <div className="space-y-4 text-center">
                <h3 className="text-lg font-semibold text-green-800">
                  QR Code Generated
                </h3>
                
                <div className="flex flex-col items-center space-y-4">
                  <div className="bg-white p-6 rounded-lg shadow-md">
                    <img 
                      src={qrCodeDataURL} 
                      alt="Patient QR Code" 
                      className="border-2 border-gray-300 rounded-lg"
                    />
                    <p className="text-sm text-gray-600 mt-2">
                      Optimized QR Code (High Detection Rate)
                    </p>
                  </div>
                </div>
                
                <p className="text-sm text-gray-600">
                  This QR code is optimized for fast scanning and works well even when slightly blurred.
                </p>
                
                <div className="flex space-x-2 justify-center">
                  <Button onClick={handleDownloadQR} variant="outline">
                    Download QR Code
                  </Button>
                  <Button 
                    onClick={() => {
                      setQrCodeDataURL("");
                      setSelectedPatient(null);
                    }}
                    variant="outline"
                  >
                    Generate Another
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {patients.length === 0 && (
        <Card>
          <CardContent className="pt-4">
            <div className="text-center py-8 text-gray-500">
              <p>No patient records found.</p>
              <p className="text-sm">Please add patients first to generate QR codes.</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default QRGenerator;
