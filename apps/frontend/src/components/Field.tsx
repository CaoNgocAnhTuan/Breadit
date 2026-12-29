// A text field with its label inside the border, and a counter while it has the focus.
export default function Field({
  label,
  value,
  onChange,
  maxLength,
  multiline,
  prefix,
  placeholder,
  required,
  autoFocus,
}: {
  label: string;
  value: string;
  onChange: (_v: string) => void;
  maxLength: number;
  multiline?: boolean;
  // Text that stands before the value, such as c/ for the address of a community.
  prefix?: string;
  placeholder?: string;
  required?: boolean;
  // The field that has the focus when its window opens.
  autoFocus?: boolean;
}) {
  const shared = {
    value,
    maxLength,
    placeholder,
    required,
    "data-autofocus": autoFocus || undefined,
    className: "w-full min-w-0 resize-none bg-transparent text-read text-white outline-none placeholder:text-textGray",
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(e.target.value),
  };

  return (
    <label className="group block rounded border border-borderGray px-2 py-1 focus-within:border-iconBlue focus-within:ring-1 focus-within:ring-iconBlue">
      <span className="flex justify-between gap-2 text-meta text-textGray group-focus-within:text-iconBlue">
        {label}
        <span aria-hidden className="invisible text-textGray group-focus-within:visible">
          {value.length} / {maxLength}
        </span>
      </span>
      <span className="flex items-center">
        {prefix && <span className="text-read text-textGray">{prefix}</span>}
        {multiline ? <textarea rows={3} {...shared} /> : <input type="text" {...shared} />}
      </span>
    </label>
  );
}
