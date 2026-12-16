import { auth, defineMcp } from "@lovable.dev/mcp-js";
import searchPlacesTool from "./tools/search-places";
import listMyListingsTool from "./tools/list-my-listings";
import getMyProfileTool from "./tools/get-my-profile";

// Vite inlines the stable ref; the published SUPABASE_URL may be a proxy.
const projectRef = import.meta.env["VITE_SUPABASE_PROJECT_ID"] ?? "project-ref-unset";

export default defineMcp({
  name: "navoaddhya",
  title: "navoaddhya",
  version: "0.1.0",
  instructions:
    "Tools for Navadhyay, a platform for Indian students to find libraries, hostels, PGs and second-hand books. Search public discovery summaries, and read the signed-in user's own profile and marketplace listings. Contact details are never returned; people talk through the in-app chat.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [searchPlacesTool, listMyListingsTool, getMyProfileTool],
});
