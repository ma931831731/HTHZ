import React, { createContext, useContext, useState, useEffect } from "react";

export type LicenseStatus = "trial" | "official" | "expired";

interface LicenseContextType {
  licenseStatus: LicenseStatus;
  setLicenseStatus: (status: LicenseStatus) => void;
  expiredDaysLeft: number;
  setExpiredDaysLeft: (days: number) => void;
}

const LicenseContext = createContext<LicenseContextType | undefined>(undefined);

export const LicenseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [licenseStatus, setLicenseStatus] = useState<LicenseStatus>(() => {
    const saved = localStorage.getItem("app_license_status");
    return (saved as LicenseStatus) || "official";
  });

  const [expiredDaysLeft, setExpiredDaysLeft] = useState<number>(() => {
    const saved = localStorage.getItem("app_expired_days");
    return saved ? parseInt(saved, 10) : 20;
  });

  useEffect(() => {
    localStorage.setItem("app_license_status", licenseStatus);
  }, [licenseStatus]);

  useEffect(() => {
    localStorage.setItem("app_expired_days", expiredDaysLeft.toString());
  }, [expiredDaysLeft]);

  return (
    <LicenseContext.Provider
      value={{
        licenseStatus,
        setLicenseStatus,
        expiredDaysLeft,
        setExpiredDaysLeft,
      }}
    >
      {children}
    </LicenseContext.Provider>
  );
};

export const useLicense = () => {
  const context = useContext(LicenseContext);
  if (!context) {
    // Fallback if not inside provider
    return {
      licenseStatus: "official" as LicenseStatus,
      setLicenseStatus: () => {},
      expiredDaysLeft: 20,
      setExpiredDaysLeft: () => {},
    };
  }
  return context;
};
