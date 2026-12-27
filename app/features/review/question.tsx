import "./question.css";

export function Question({ id, children }: { id?: string; children: string }) {
  return (
    <p className="question" id={id}>
      {children}
    </p>
  );
}
