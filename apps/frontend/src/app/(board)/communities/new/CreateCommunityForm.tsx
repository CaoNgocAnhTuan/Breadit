"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { buttonClass } from "@/lib/ui";
import Field from "@/components/Field";

export default function CreateCommunityForm() {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await api("/api/communities", {
        method: "POST",
        body: JSON.stringify({
          name,
          slug,
          description,
        }),
      });

      if (res.ok) {
        router.push(`/c/${slug}`);
      } else {
        try {
          const data = await res.json();
          const msg = data?.message;
          setError(Array.isArray(msg) ? msg[0] : (msg || "Something went wrong"));
        } catch {
          setError("Something went wrong");
        }
      }
    } catch (_err) {
      setError("Failed to create community");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Field label="Name" value={name} onChange={setName} maxLength={50} placeholder="Community Name" required />
      <Field
        label="Slug (url)"
        prefix="c/"
        value={slug}
        onChange={(v) => setSlug(v.toLowerCase().replace(/[^a-z0-9_]/g, ""))}
        maxLength={30}
        placeholder="community_slug"
        required
      />
      <Field
        label="Description"
        value={description}
        onChange={setDescription}
        maxLength={255}
        placeholder="What is this community about?"
        multiline
      />

      {error && <p className="text-body text-red-500">{error}</p>}

      <button type="submit" disabled={loading} className={`${buttonClass("white", 52)} w-full`}>
        {loading ? "Creating..." : "Create Community"}
      </button>
    </form>
  );
}
