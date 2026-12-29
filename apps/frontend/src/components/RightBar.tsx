import Recommendations from "./Recommendations";
import PopularTags from "./PopularTags";
import Search from "./Search";
import ChatToggleButton from "./ChatToggleButton";

const RightBar = () => {
  return (
    <div className="sticky top-0 flex h-screen flex-col gap-4 pt-1.5">
      <Search />
      <div className="no-scrollbar flex min-h-0 flex-col gap-4 overflow-y-auto pb-4">
        <Recommendations />
        <PopularTags />
        <p className="px-4 text-micro text-textGray">© 2026 CaoNgocAnhTuan ~ Thesis.</p>
      </div>
      {/* At the edge of the window: the chat popups leave 80 px free there. */}
      <div className="fixed bottom-4 right-4 z-[60]">
        <ChatToggleButton />
      </div>
    </div>
  );
};

export default RightBar;
