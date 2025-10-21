import { getCookie } from "cookies-next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";



function Page() {
  return redirect("/admin/login");
}

export default Page;
