import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Code2,
  LoaderCircle,
  Server,
  Trash2,
  XCircle,
} from "lucide-react";

function getStep(event) {
  if (event.source === "frontend") return 1;
  if (event.source === "backend" || event.source === "system") return 2;
  if (event.source === "stripe-api" || event.source === "mock-stripe") return 3;
  if (event.source === "webhook") return 4;
  return 2;
}

const stepTitles = {
  1: "Solicitud iniciada",
  2: "Backend procesó la operación",
  3: "Stripe respondió",
  4: "Resultado final",
};

function getStatus(events, step) {
  const matching = events.filter((event) => getStep(event) === step);
  if (!matching.length) return "waiting";
  if (matching.some((event) => event.level === "error")) return "error";
  if (matching.some((event) => event.level === "success")) return "success";
  return "processing";
}

function StatusIcon({ status }) {
  if (status === "success") return <CheckCircle2 size={18} />;
  if (status === "error") return <XCircle size={18} />;
  if (status === "processing") {
    return <LoaderCircle className="inspector-spinner" size={18} />;
  }
  return <Circle size={18} />;
}

function FriendlyStep({ number, events }) {
  const [expanded, setExpanded] = useState(false);
  const stepEvents = events.filter((event) => getStep(event) === number);
  const status = getStatus(events, number);
  const latestEvent = stepEvents[0];

  return (
    <article className={`inspector-step inspector-step--${status}`}>
      <div className="inspector-step__status">
        <StatusIcon status={status} />
      </div>
      <div className="inspector-step__content">
        <div className="inspector-step__heading">
          <span>Paso {number}</span>
          <strong>{stepTitles[number]}</strong>
        </div>
        <p>{latestEvent?.detail || "Este paso todavía no ha comenzado."}</p>

        {stepEvents.length > 0 && (
          <button
            type="button"
            className="inspector-step__details-button"
            onClick={() => setExpanded((current) => !current)}
          >
            {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            {expanded ? "Ocultar detalles" : "Ver detalles técnicos"}
          </button>
        )}

        {expanded && (
          <div className="inspector-step__details">
            {stepEvents.map((event) => (
              <div className="inspector-event" key={event.id}>
                <header>
                  <span>{event.source}</span>
                  <time>
                    {event.timestamp
                      ? new Date(event.timestamp).toLocaleTimeString("es-MX", {
                          hour12: false,
                        })
                      : ""}
                  </time>
                </header>
                <strong>{event.title}</strong>
                <p>{event.detail}</p>
                {event.payload && (
                  <pre>{JSON.stringify(event.payload, null, 2)}</pre>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}

export default function ConsolePanel({ consoleState }) {
  const [showRawData, setShowRawData] = useState(false);
  const events = useMemo(() => consoleState.events || [], [consoleState.events]);
  const hasError = events.some((event) => event.level === "error");
  const completed =
    consoleState.status === "success" ||
    events.some(
      (event) => event.source === "webhook" && event.level === "success",
    );

  return (
    <aside className="console-panel console-panel--friendly">
      <header className="console-header">
        <div>
          <span className="console-icon">
            <Server size={18} />
          </span>
          <span>
            <strong>Flujo de la operación</strong>
            <small>{consoleState.mode} mode · explicación paso a paso</small>
          </span>
        </div>
        <span className={`connection connection--${consoleState.connection}`}>
          <i />
          {consoleState.connection}
        </span>
      </header>

      <div
        className={`inspector-summary ${
          hasError
            ? "inspector-summary--error"
            : completed
              ? "inspector-summary--success"
              : ""
        }`}
      >
        {hasError ? (
          <XCircle size={19} />
        ) : completed ? (
          <CheckCircle2 size={19} />
        ) : (
          <LoaderCircle className="inspector-spinner" size={19} />
        )}
        <div>
          <strong>
            {hasError
              ? "La operación necesita atención"
              : completed
                ? "Operación completada"
                : "Esperando una operación"}
          </strong>
          <span>
            {hasError
              ? "Abre el paso marcado para ver qué ocurrió."
              : completed
                ? "El escenario terminó correctamente."
                : "Ejecuta una demo para comenzar."}
          </span>
        </div>
      </div>

      <div className="inspector-flow">
        {[1, 2, 3, 4].map((step) => (
          <FriendlyStep key={step} number={step} events={events} />
        ))}
      </div>

      <div className="inspector-raw">
        <button type="button" onClick={() => setShowRawData((value) => !value)}>
          <Code2 size={15} />
          {showRawData ? "Ocultar request y response" : "Ver request y response"}
        </button>
        <button type="button" onClick={consoleState.clearEvents}>
          <Trash2 size={15} />
          Limpiar actividad
        </button>

        {showRawData && (
          <div className="inspector-raw__content">
            <section>
              <span>Request</span>
              <pre>
                {consoleState.request
                  ? JSON.stringify(consoleState.request, null, 2)
                  : "Todavía no hay request."}
              </pre>
            </section>
            <section>
              <span>Response</span>
              <pre>
                {consoleState.response
                  ? JSON.stringify(consoleState.response, null, 2)
                  : "Todavía no hay response."}
              </pre>
            </section>
            {consoleState.objects?.length > 0 && (
              <section>
                <span>Objetos relacionados</span>
                <pre>{JSON.stringify(consoleState.objects, null, 2)}</pre>
              </section>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
