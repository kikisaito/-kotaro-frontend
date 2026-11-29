// Las pruebas no escriben el log del BFF en la consola (las que lo comprueban lo capturan).
import { setLogSink } from "@/server/bff/log";

setLogSink(() => undefined);
