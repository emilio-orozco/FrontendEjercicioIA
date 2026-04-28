// src/features/tickets/TicketDetailPage.tsx — stub

import { useParams } from 'react-router-dom';

export function TicketDetailPage() {
  const { id } = useParams<{ id: string }>();

  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold text-on-surface">Ticket #{id}</h1>
    </div>
  );
}
