export type PropertyProfile = {
  displayName: string;
  phone: string;
  email: string;
  location: string;
  address: string;
  legalIdentity: string;
  timezone: string;
  currency: string;
};

const profiles: Record<string, PropertyProfile> = {
  "oceanview-apartments": {
    displayName: "Oceanview Apartments",
    phone: "08023465780",
    email: "reception@oceanviewapartments.com",
    location: "Victoria Island, Lagos, Nigeria",
    address: "14 Ahmadu Bello Way, Victoria Island, Lagos",
    legalIdentity: "Oceanview Hospitality Ltd.",
    timezone: "Africa/Lagos",
    currency: "NGN",
  },
  "grand-palace-hotel": {
    displayName: "Grand Palace Hotel",
    phone: "08091234567",
    email: "reception@grandpalacehotel.com",
    location: "Ikeja, Lagos, Nigeria",
    address: "27 Obafemi Awolowo Way, Ikeja, Lagos",
    legalIdentity: "Grand Palace Hospitality Ltd.",
    timezone: "Africa/Lagos",
    currency: "NGN",
  },
};

export function getPropertyProfile(propertyId: string) {
  return profiles[propertyId] ?? null;
}
