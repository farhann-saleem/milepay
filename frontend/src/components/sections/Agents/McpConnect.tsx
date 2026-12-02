// "What the server saw": tabs with the attempted request, the server's response and the allowed moves.
import { CodeTabs } from "./CodeTabs";
import { connect, rules, type Story } from "./data";

export function McpConnect({
  className,
  story,
  style,
}: {
  className?: string;
  story: Story;
  style?: React.CSSProperties;
}) {
  return (
    <div className={className} data-request-box style={style}>
      <p className="m-0 mb-3 flex flex-wrap items-baseline gap-x-2 text-sm leading-[1.4]">
        <span className="font-medium text-hp-ink">{connect.title}</span>
        <span className="text-hp-muted">{connect.subtitle}</span>
      </p>
      <CodeTabs
        tabs={[
          { label: "Request", code: story.request, language: "http" },
          { label: "Response", code: story.response, language: "json" },
          { label: "Allowed moves", code: rules, language: "text" },
        ]}
        title={connect.title}
      />
    </div>
  );
}
