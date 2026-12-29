import LeftMenu from "./LeftMenu";
import Socket from "./Socket";
import { getSession } from "@/lib/session";

// The server part of the left bar: it reads the session. The menu itself runs in the browser.
const LeftBar = async () => {
  const session = await getSession();
  const user = session?.user;

  return (
    <>
      {user && <Socket />}
      <LeftMenu
        username={user?.username ?? null}
        displayName={user?.displayName ?? null}
        img={user?.img ?? null}
        isAdmin={user?.role === "ADMIN"}
      />
    </>
  );
};

export default LeftBar;
