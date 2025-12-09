import { component$ } from "@builder.io/qwik";
import type { DocumentHead } from "@builder.io/qwik-city";
import ChessBoard from "../components/chess/ChessBoard";

export default component$(() => {
  return (
    <main>
      <ChessBoard />
    </main>
  );
});

export const head: DocumentHead = {
  title: "Ajedrez Cuántico | Quantum Chess",
  meta: [
    {
      name: "description",
      content: "Juega ajedrez cuántico con mecánicas de superposición y entrelazamiento. Un motor de ajedrez innovador.",
    },
    {
      name: "keywords",
      content: "ajedrez, chess, quantum, cuántico, juego, game",
    },
  ],
};
