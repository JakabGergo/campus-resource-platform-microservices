declare module "auth/App" {
  import type { ComponentType } from "react";
  const App: ComponentType<{
    onLogin?: (user: import("@unireserve/platform").User) => void;
    onLogout?: () => void;
  }>;
  export default App;
}
declare module "resources/App" {
  import type { ComponentType } from "react";
  const App: ComponentType;
  export default App;
}
declare module "bookings/App" {
  import type { ComponentType } from "react";
  const App: ComponentType;
  export default App;
}
declare module "notifications/App" {
  import type { ComponentType } from "react";
  const App: ComponentType;
  export default App;
}
