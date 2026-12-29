import { Barcode, CalendarClock, FileCheck2, Globe, MapPin, MapPinCheck, MapPinned, PackageOpen, Scale } from "lucide-react"

export const site = "https://www.17track.net/en"
export const tools = [
  ["index.html", "HS Code Lookup", "Find a six-digit HS code by product or code.", Globe, "#1a4ec4", "#4989f2"],
  ["hts.html", "HTS Code Lookup", "Check U.S. import codes and general duty rates.", Barcode, "#393fb0", "#737de1"],
  ["schedule-b.html", "Schedule B Code Lookup", "Find ten-digit codes for goods exported from the U.S.", PackageOpen, "#6441b5", "#9576dc"],
  [site + "/tools/zip-code", "ZIP Code Lookup", "Look up U.S. ZIP codes by city, county or state.", MapPin, "#08757a", "#29a9a5"],
  [site + "/tools/transit-time-calculator", "Transit Time Calculator", "Estimate delivery time between two locations.", CalendarClock, "#36508e", "#6d91c6"],
  [site + "/tools/shipping-rate-calculator", "Shipping Rate Calculator", "Estimate shipping costs for your parcel.", Scale, "#1e5dba", "#419ae2"],
  [site + "/tools/customs-clearance-tracker", "Customs Clearance Guide", "Build a document checklist and validate entry numbers.", FileCheck2, "#147568", "#36a78b"],
  [site + "/tools/remote-area-lookup", "Remote Area Lookup", "Check whether an address is in a remote area.", MapPinned, "#116999", "#38a7c7"],
  [site + "/tools/address-standardizer", "Address Standardizer", "Format a delivery address for shipping.", MapPinCheck, "#534a9e", "#8f82d9"],
].map(([href, name, description, icon, iconStart, iconEnd]) => ({ href, name, description, icon, iconStart, iconEnd }))
