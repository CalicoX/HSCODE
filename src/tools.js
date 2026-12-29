import { Barcode, CalendarClock, FileCheck2, Globe, MapPin, MapPinCheck, MapPinned, PackageOpen, Scale } from "lucide-react"

export const site = "https://www.17track.net/en"
export const tools = [
  ["index.html", "HS Code Lookup", "Find a six-digit HS code by product or code.", Globe],
  ["hts.html", "HTS Code Lookup", "Check U.S. import codes and general duty rates.", Barcode],
  ["schedule-b.html", "Schedule B Code Lookup", "Find ten-digit codes for goods exported from the U.S.", PackageOpen],
  [site + "/tools/zip-code", "ZIP Code Lookup", "Look up U.S. ZIP codes by city, county or state.", MapPin],
  [site + "/tools/transit-time-calculator", "Transit Time Calculator", "Estimate delivery time between two locations.", CalendarClock],
  [site + "/tools/shipping-rate-calculator", "Shipping Rate Calculator", "Estimate shipping costs for your parcel.", Scale],
  [site + "/tools/customs-clearance-tracker", "Customs Clearance Guide", "Build a document checklist and validate entry numbers.", FileCheck2],
  [site + "/tools/remote-area-lookup", "Remote Area Lookup", "Check whether an address is in a remote area.", MapPinned],
  [site + "/tools/address-standardizer", "Address Standardizer", "Format a delivery address for shipping.", MapPinCheck],
].map(([href, name, description, icon]) => ({ href, name, description, icon }))
