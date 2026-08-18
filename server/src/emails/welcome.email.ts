/**
 * Templates are kept separate from business logic (CLAUDE.md §56) — the
 * auth service calls this to get {subject, html} and hands it to
 * email.service.ts; it never builds HTML inline itself.
 */
export function welcomeEmailTemplate(fullName: string): { subject: string; html: string } {
  return {
    subject: 'Welcome to Dreamora Collections',
    html: `
      <div style="font-family: Inter, Arial, sans-serif; color:#222222;">
        <h2 style="color:#071A2F;">Welcome, ${fullName}</h2>
        <p>Thank you for creating an account with Dreamora Collections.</p>
        <p>Explore premium Pakistani home textiles — bedsheets, sofa covers,
        comforters, and more.</p>
      </div>
    `,
  };
}
