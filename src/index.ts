import app from "./app";
import { ENV } from "./utils/env/env";

// port
const PORT = ENV.PORT || 3000;

// start server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
