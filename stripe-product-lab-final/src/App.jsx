import { useMemo, useState } from "react";
import Sidebar from "./components/Sidebar";
import ProductWorkspace from "./components/ProductWorkspace";
import ConsolePanel from "./components/ConsolePanel";
import { products, recipes } from "./data/catalog";
import { useLabConsole } from "./hooks/useLabConsole";
import { useTheme } from "./hooks/useTheme";
import CustomerPanel from "./components/CustomerPanel";

export default function App() {
  const [selection, setSelection] = useState({ type: "product", id: "payments" });
  const consoleState = useLabConsole();
  const { theme, toggleTheme } = useTheme();

  const selectedItem = useMemo(() => {
    const source = selection.type === "recipe" ? recipes : products;
    return source.find((item) => item.id === selection.id) ?? products[0];
  }, [selection]);

  function selectItem(type, id) {
    setSelection({ type, id });
    consoleState.clearInspection();
  }

  return (
    <div className="app-shell">
      <Sidebar
        selection={selection}
        onSelect={selectItem}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
      <main className="workspace">
        <CustomerPanel />
        <ProductWorkspace
          item={selectedItem}
          itemType={selection.type}
          consoleState={consoleState}
        />
      </main>
      <ConsolePanel consoleState={consoleState} />
    </div>
  );
}
