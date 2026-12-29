import PageHeader from "@/components/PageHeader";
import CreateCommunityForm from "./CreateCommunityForm";

export default function NewCommunityPage() {
  return (
    <div>
      <PageHeader title="Create a Community" back="/communities" />
      <div className="p-4">
        <CreateCommunityForm />
      </div>
    </div>
  );
}
