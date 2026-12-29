import { Barcode, CalendarClock, FileCheck2, Globe, MapPin, MapPinCheck, MapPinned, PackageOpen, Scale } from "lucide-react"

export const site = "https://www.17track.net/en"
export const tools = [
  ["index.html", "HS Code Lookup", "Find a six-digit HS code by product or code.", Globe, 221],
  ["hts.html", "HTS Code Lookup", "Check U.S. import codes and general duty rates.", Barcode, 237],
  ["schedule-b.html", "Schedule B Code Lookup", "Find ten-digit codes for goods exported from the U.S.", PackageOpen, 262],
  [site + "/tools/zip-code", "ZIP Code Lookup", "Look up U.S. ZIP codes by city, county or state.", MapPin, 174],
  [site + "/tools/transit-time-calculator", "Transit Time Calculator", "Estimate delivery time between two locations.", CalendarClock, 30],
  [site + "/tools/shipping-rate-calculator", "Shipping Rate Calculator", "Estimate shipping costs for your parcel.", Scale, 210],
  [site + "/tools/customs-clearance-tracker", "Customs Clearance Guide", "Build a document checklist and validate entry numbers.", FileCheck2, 154],
  [site + "/tools/remote-area-lookup", "Remote Area Lookup", "Check whether an address is in a remote area.", MapPinned, 193],
  [site + "/tools/address-standardizer", "Address Standardizer", "Format a delivery address for shipping.", MapPinCheck, 344],
].map(([href, name, description, icon, hue]) => ({ href, name, description, icon, hue }))
