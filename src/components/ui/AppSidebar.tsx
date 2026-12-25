import Link from "next/link";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
} from "@/components/ui/sidebar";
import SidebarGroupContent from "./SidebarGroupContent";
import ReviewButton from "./ReviewButton";
import SupportButton from "./SupportButton";

export default function AppSidebar({ isLoggedIn }: { isLoggedIn: boolean }) {
  return (
    <Sidebar className="border-r">
      <SidebarContent className="custom-scrollbar">
        <SidebarGroup>
          <SidebarGroupLabel className="mb-2 mt-2 text-lg">
            {isLoggedIn ? (
              "Your Notes"
            ) : (
              <p>
                <Link href="/login" className="underline">
                  Login
                </Link>{" "}
                to see your notes
              </p>
            )}
          </SidebarGroupLabel>
          {isLoggedIn && <SidebarGroupContent />}
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SupportButton />
        <ReviewButton />
      </SidebarFooter>
    </Sidebar>
  );
}
