// GENERADO por scripts/contract.mjs (openapi-typescript). No editar a mano.
// sha256 del contrato: ebed9d59617b6932d2035d82f35643ca4f8eaecbdee50f77214c31933ba8e701
export type paths = {
  "/health": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Sonda de vida */
    get: operations["getHealth"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/health/ready": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** La base de datos responde */
    get: operations["getReady"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/openapi.yaml": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Este contrato */
    get: operations["getContract"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/openapi.json": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Este contrato, en JSON */
    get: operations["getContractJson"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/terms": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Versión vigente de los términos */
    get: operations["getTerms"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/auth/register": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Crear cuenta */
    post: operations["register"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/auth/login": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Iniciar sesión (con TOTP si el MFA está activo) */
    post: operations["login"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/auth/refresh": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Rotar el refresh token */
    post: operations["refreshTokens"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/auth/logout": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Cerrar la sesión */
    post: operations["logout"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/me": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Mi perfil */
    get: operations["getMe"];
    put?: never;
    post?: never;
    /** Dar de baja la cuenta y todos sus proyectos */
    delete: operations["deleteAccount"];
    options?: never;
    head?: never;
    /** Cambiar el correo */
    patch: operations["updateMe"];
    trace?: never;
  };
  "/me/password": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    /** Cambiar la contraseña (corta todas las sesiones) */
    put: operations["changePassword"];
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/me/terms": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Aceptar los términos */
    post: operations["acceptTerms"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/mfa/setup": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Generar el secreto TOTP */
    post: operations["setupMfa"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/mfa/activate": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Activar el MFA */
    post: operations["activateMfa"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/mfa/disable": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Desactivar el MFA */
    post: operations["disableMfa"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/projects": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Mis proyectos */
    get: operations["listProjects"];
    put?: never;
    /** Crear un proyecto */
    post: operations["createProject"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/projects/{project_id}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Un proyecto */
    get: operations["getProject"];
    put?: never;
    post?: never;
    /** Borrar el proyecto y todo su contenido */
    delete: operations["deleteProject"];
    options?: never;
    head?: never;
    /** Editar (cambiar la URL reinicia la verificación) */
    patch: operations["updateProject"];
    trace?: never;
  };
  "/projects/{project_id}/verification": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Instrucciones de verificación */
    get: operations["getVerification"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/projects/{project_id}/verification/check": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Comprobar la propiedad */
    post: operations["checkVerification"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/projects/{project_id}/contracts": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Versiones del contrato */
    get: operations["listContracts"];
    put?: never;
    /** Subir un contrato */
    post: operations["importContract"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/projects/{project_id}/contracts/import-url": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Descargar el contrato de una URL */
    post: operations["importContractFromUrl"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/projects/{project_id}/contracts/{number}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Una versión con sus diferencias */
    get: operations["getContractVersion"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/projects/{project_id}/contracts/{number}/document": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** El documento original */
    get: operations["getContractDocument"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/projects/{project_id}/operations": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Operaciones y su política */
    get: operations["listOperations"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    /** Confirmar la política de varias */
    patch: operations["updateOperations"];
    trace?: never;
  };
  "/projects/{project_id}/operations/{operation_id}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    /** Política y parámetros de recurso de una */
    patch: operations["updateOperation"];
    trace?: never;
  };
  "/projects/{project_id}/identities": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Identidades de prueba */
    get: operations["listIdentities"];
    put?: never;
    /** Crear (la credencial se cifra y nunca se devuelve) */
    post: operations["createIdentity"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/projects/{project_id}/identities/{identity_id}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post?: never;
    /** Baja lógica (sus hallazgos abiertos se resuelven) */
    delete: operations["deleteIdentity"];
    options?: never;
    head?: never;
    /** Editar */
    patch: operations["updateIdentity"];
    trace?: never;
  };
  "/projects/{project_id}/identities/{identity_id}/test": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Probar la credencial */
    post: operations["testIdentity"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/projects/{project_id}/resources": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Recursos de cada identidad */
    get: operations["listResources"];
    put?: never;
    /** Agregar un recurso */
    post: operations["createResource"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/projects/{project_id}/resources/{resource_id}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post?: never;
    /** Borrar un recurso */
    delete: operations["deleteResource"];
    options?: never;
    head?: never;
    /** Editar un recurso */
    patch: operations["updateResource"];
    trace?: never;
  };
  "/projects/{project_id}/resources/discover": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Descubrir recursos de cada identidad */
    post: operations["discoverResources"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/projects/{project_id}/runs": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Historial y módulos */
    get: operations["listRuns"];
    put?: never;
    /** Encolar una ejecución */
    post: operations["createRun"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/projects/{project_id}/runs/{number}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Una ejecución, su progreso y lo que no se pudo borrar */
    get: operations["getRun"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/projects/{project_id}/runs/{number}/events": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Progreso en vivo (SSE: progress, end, reconnect). Máximo 2 por usuario y 4 en total: 429 too_many_streams */
    get: operations["streamRunEvents"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/projects/{project_id}/runs/{number}/cancel": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Cancelar */
    post: operations["cancelRun"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/projects/{project_id}/runs/{number}/repeat": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Repetir con la misma configuración */
    post: operations["repeatRun"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/projects/{project_id}/runs/{number}/matrix": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Matriz identidad × operación */
    get: operations["getRunMatrix"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/projects/{project_id}/findings": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Hallazgos, del más grave al menos */
    get: operations["listFindings"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/projects/{project_id}/findings/export": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Los mismos filtros en Excel (máx. 5 000) */
    get: operations["exportFindings"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/projects/{project_id}/findings/{finding_id}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Detalle con recomendación, ocurrencias y eventos */
    get: operations["getFinding"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/projects/{project_id}/findings/{finding_id}/accept": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Aceptar el riesgo o marcar falso positivo */
    post: operations["acceptFinding"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/projects/{project_id}/findings/{finding_id}/revert": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Deshacer la aceptación */
    post: operations["revertFinding"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/projects/{project_id}/runs/{number}/report": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Reporte (JSON, HTML imprimible o Excel) */
    get: operations["getRunReport"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/projects/{project_id}/runs/{number}/protection-package": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Generar el paquete de protección (.zip) */
    post: operations["createProtectionPackage"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/projects/{project_id}/protection-packages": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Paquetes generados */
    get: operations["listProtectionPackages"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/admin/stats": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * Métricas anónimas
     * @description Solo administradores con MFA activo y una sesión iniciada con el segundo factor.
     */
    get: operations["getAdminStats"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/admin/audit-log": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * Bitácora (paginada por id)
     * @description Solo administradores con MFA activo y una sesión iniciada con el segundo factor.
     */
    get: operations["listAuditLog"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
};
export type webhooks = Record<string, never>;
export type components = {
  schemas: {
    /** ContractUrlIn */
    ContractUrlIn: {
      /** Url */
      url: string;
    };
    /**
     * CredentialIn
     * @description Solo los campos del tipo de la identidad (credential_problem lo comprueba).
     */
    CredentialIn: {
      /**
       * Token
       * @default null
       */
      token?: string | null;
      /**
       * Value
       * @default null
       */
      value?: string | null;
      /**
       * Username
       * @default null
       */
      username?: string | null;
      /**
       * Password
       * @default null
       */
      password?: string | null;
      /**
       * Username Field
       * @default null
       */
      username_field?: string | null;
      /**
       * Password Field
       * @default null
       */
      password_field?: string | null;
      /**
       * Token Field
       * @default null
       */
      token_field?: string | null;
    };
    /** DeleteAccountIn */
    DeleteAccountIn: {
      /** Current Password */
      current_password: string;
      /** Confirm Username */
      confirm_username: string;
    };
    /** DiscoverIn */
    DiscoverIn: Record<string, never>;
    /** EmailIn */
    EmailIn: {
      /**
       * Email
       * Format: email
       */
      email: string;
    };
    /** FindingAcceptIn */
    FindingAcceptIn: {
      /** Reason */
      reason: string;
      /** Justification */
      justification: string;
    };
    /** IdentityIn */
    IdentityIn: {
      /** Name */
      name: string;
      /**
       * Role
       * @default user
       */
      role?: string;
      /**
       * Role Label
       * @default null
       */
      role_label?: string | null;
      /** Auth Type */
      auth_type: string;
      credential: components["schemas"]["CredentialIn"];
      /**
       * Field Name
       * @default null
       */
      field_name?: string | null;
      /**
       * Login Operation Id
       * @default null
       */
      login_operation_id?: string | null;
    };
    /** IdentityPatch */
    IdentityPatch: {
      /**
       * Name
       * @default null
       */
      name?: string | null;
      /**
       * Role
       * @default null
       */
      role?: string | null;
      /**
       * Role Label
       * @default null
       */
      role_label?: string | null;
      /** @default null */
      credential?: components["schemas"]["CredentialIn"] | null;
      /**
       * Field Name
       * @default null
       */
      field_name?: string | null;
      /**
       * Login Operation Id
       * @default null
       */
      login_operation_id?: string | null;
    };
    /** IdentityTestIn */
    IdentityTestIn: {
      /**
       * Operation Id
       * @default null
       */
      operation_id?: string | null;
    };
    /**
     * LimitsIn
     * @description Límites por ejecución (RF-47 de hindama).
     */
    LimitsIn: {
      /**
       * Rps
       * @default 5
       */
      rps?: number;
      /**
       * Max Requests
       * @default 1000
       */
      max_requests?: number;
      /**
       * Max Minutes
       * @default 15
       */
      max_minutes?: number;
    };
    /** LoginIn */
    LoginIn: {
      /** Username */
      username: string;
      /** Password */
      password: string;
      /**
       * Totp
       * @default null
       */
      totp?: string | null;
    };
    /** MfaCodeIn */
    MfaCodeIn: {
      /** Code */
      code: string;
    };
    /** MfaDisableIn */
    MfaDisableIn: {
      /** Code */
      code: string;
      /** Current Password */
      current_password: string;
    };
    /** OperationPatch */
    OperationPatch: {
      /**
       * Policy
       * @default null
       */
      policy?: string | null;
      /**
       * Owner Field
       * @default null
       */
      owner_field?: string | null;
      /**
       * Resource Parameters
       * @default null
       */
      resource_parameters?: components["schemas"]["ResourceParameterIn"][] | null;
    };
    /** OperationsBulkIn */
    OperationsBulkIn: {
      /** Operation Ids */
      operation_ids: string[];
      /** Policy */
      policy: string | null;
      /**
       * Owner Field
       * @default null
       */
      owner_field?: string | null;
    };
    /** PasswordChangeIn */
    PasswordChangeIn: {
      /** Current Password */
      current_password: string;
      /** Password */
      password: string;
    };
    /** ProjectDeleteIn */
    ProjectDeleteIn: {
      /** Confirm Name */
      confirm_name: string;
    };
    /** ProjectIn */
    ProjectIn: {
      /** Name */
      name: string;
      /**
       * Description
       * @default null
       */
      description?: string | null;
      /** Base Url */
      base_url: string;
    };
    /** ProjectPatch */
    ProjectPatch: {
      /**
       * Name
       * @default null
       */
      name?: string | null;
      /**
       * Description
       * @default null
       */
      description?: string | null;
      /**
       * Base Url
       * @default null
       */
      base_url?: string | null;
    };
    /** RefreshIn */
    RefreshIn: {
      /** Refresh Token */
      refresh_token: string;
    };
    /** RegisterIn */
    RegisterIn: {
      /** Username */
      username: string;
      /**
       * Email
       * Format: email
       */
      email: string;
      /** Password */
      password: string;
    };
    /** ResourceIn */
    ResourceIn: {
      /**
       * Identity Id
       * Format: uuid
       */
      identity_id: string;
      /** Resource Type */
      resource_type: string;
      /** Value */
      value: string;
    };
    /** ResourceParameterIn */
    ResourceParameterIn: {
      /** Name */
      name: string;
      /** Type */
      type: string;
    };
    /** ResourcePatch */
    ResourcePatch: {
      /**
       * Identity Id
       * @default null
       */
      identity_id?: string | null;
      /**
       * Resource Type
       * @default null
       */
      resource_type?: string | null;
      /**
       * Value
       * @default null
       */
      value?: string | null;
    };
    /** RunIn */
    RunIn: {
      /** Modules */
      modules: string[];
      limits?: components["schemas"]["LimitsIn"];
      /**
       * Confirm Risk
       * @default false
       */
      confirm_risk?: boolean;
    };
    /** TermsIn */
    TermsIn: {
      /** Version */
      version: string;
    };
    /** TermsOut */
    TermsOut: {
      /** Current Version */
      current_version: string;
      /** Accepted Version */
      accepted_version: string | null;
      /** Accepted At */
      accepted_at: string | null;
      /** Accepted */
      accepted: boolean;
    };
    /** TokensOut */
    TokensOut: {
      /** Access Token */
      access_token: string;
      /** Refresh Token */
      refresh_token: string;
      /**
       * Token Type
       * @default Bearer
       */
      token_type?: string;
      /** Expires In */
      expires_in: number;
    };
    /**
     * UserOut
     * @description Datos del propio usuario. Sin hash, contadores ni secretos, aunque se agreguen al modelo.
     */
    UserOut: {
      /** Id */
      id: string;
      /** Username */
      username: string;
      /** Email */
      email: string;
      /** Role */
      role: string;
      /** Mfa Enabled */
      mfa_enabled: boolean;
      /**
       * Created At
       * Format: date-time
       */
      created_at: string;
      terms: components["schemas"]["TermsOut"];
    };
    /** VerificationCheckIn */
    VerificationCheckIn: {
      /** Method */
      method: string;
    };
    Problem: {
      type: string;
      title: string;
      status: number;
      code: string;
      request_id?: string | null;
    } & {
      [key: string]: unknown;
    };
    Health: {
      status: string;
      version: string;
      lab_mode: boolean;
    };
    Ready: {
      status: string;
    };
    Terms: {
      current_version: string;
    };
    Message: {
      status: string;
      message: string;
    };
    MfaSetup: {
      secret: string;
      otpauth_uri: string;
      message: string;
    };
    Project: {
      /** Format: uuid */
      id: string;
      name: string;
      description: string | null;
      base_url: string;
      host: string;
      is_lab: boolean;
      verification: {
        /** @enum {string} */
        status: "pending" | "verified";
        method: string | null;
        verified_at: string | null;
      };
      /** Format: date-time */
      created_at: string;
      /** Format: date-time */
      updated_at: string;
      summary: {
        open_findings: {
          critical: number;
          high: number;
          medium: number;
          low: number;
          info: number;
          total: number;
        };
        last_run: {
          number: number;
          /** @enum {string} */
          status: "queued" | "running" | "completed" | "cancelled" | "failed";
          /** Format: date-time */
          created_at: string;
          finished_at: string | null;
        } | null;
        concluded: boolean;
      };
    };
    ProjectList: {
      items: components["schemas"]["Project"][];
    };
    VerificationInstructions: {
      status: string;
      method: string | null;
      verified_at: string | null;
      code: string;
      methods: {
        file: {
          url: string;
          content: string;
        };
        dns: {
          name: string;
          type: string;
          value: string;
        };
        lab: {
          available: boolean;
        };
      };
    };
    ContractDiff: {
      added: string[];
      removed: string[];
      modified: string[];
    };
    ContractImport: {
      number: number;
      source: string;
      source_url: string | null;
      format: string;
      openapi_version: string;
      title: string | null;
      sha256: string;
      operations: number;
      warnings: unknown[];
      diff: components["schemas"]["ContractDiff"];
    };
    ContractVersion: {
      number: number;
      source: string;
      source_url: string | null;
      format: string;
      openapi_version: string;
      sha256: string;
      /** Format: date-time */
      created_at: string;
      operations: number;
      warnings: number;
    };
    ContractVersionList: {
      items: components["schemas"]["ContractVersion"][];
    };
    ContractVersionDetail: {
      number: number;
      source: string;
      source_url: string | null;
      format: string;
      openapi_version: string;
      sha256: string;
      /** Format: date-time */
      created_at: string;
      operations: number;
      warnings: unknown[];
      diff: components["schemas"]["ContractDiff"];
    };
    Operation: {
      /** Format: uuid */
      id: string;
      method: string;
      path: string;
      normalized_path: string;
      operation_id: string | null;
      suggested_policy: string | null;
      policy: string | null;
      confirmed: boolean;
      owner_field: string | null;
      resource_parameters: {
        name: string;
        type: string;
      }[];
      retired: boolean;
      declares_security: boolean;
      parameters: {
        name: string | null;
        in: string | null;
        required: boolean;
      }[];
    };
    OperationList: {
      items: components["schemas"]["Operation"][];
      summary: {
        total: number;
        confirmed: number;
        pending: number;
      };
    };
    BulkUpdate: {
      updated: number;
    };
    Identity: {
      /** Format: uuid */
      id: string;
      name: string;
      role: string;
      role_label: string | null;
      auth_type: string;
      anonymous: boolean;
      credential_suffix: string | null;
      field_name: string | null;
      login_operation_id: string | null;
      status: string;
      resources: number;
      last_tested_at: string | null;
      last_test_status_code: number | null;
    };
    IdentityList: {
      items: components["schemas"]["Identity"][];
    };
    IdentityTest: {
      ok: boolean;
      status_code: number | null;
      reason: string | null;
      operation: string;
    };
    Resource: {
      /** Format: uuid */
      id: string;
      /** Format: uuid */
      identity_id: string;
      identity_name: string | null;
      resource_type: string;
      value: string;
      source: string;
    };
    ResourceList: {
      items: components["schemas"]["Resource"][];
    };
    Discovery: {
      created: number;
      ambiguous: unknown[];
      ambiguous_total: number;
      requests: number;
      errors: unknown[];
    };
    RunProgress: {
      requests_sent: number;
      current_module: string | null;
      cells_planned: number;
      cells_evaluated: number;
      percent: number;
    };
    Run: {
      number: number;
      /** @enum {string} */
      status: "queued" | "running" | "completed" | "cancelled" | "failed";
      end_reason: string | null;
      config: {
        [key: string]: unknown;
      };
      /** Format: date-time */
      created_at: string;
      started_at: string | null;
      finished_at: string | null;
      cancel_requested: boolean;
      progress: components["schemas"]["RunProgress"];
      repeat_of: number | null;
    };
    RunDetail: {
      number: number;
      /** @enum {string} */
      status: "queued" | "running" | "completed" | "cancelled" | "failed";
      end_reason: string | null;
      config: {
        [key: string]: unknown;
      };
      /** Format: date-time */
      created_at: string;
      started_at: string | null;
      finished_at: string | null;
      cancel_requested: boolean;
      progress: components["schemas"]["RunProgress"];
      repeat_of: number | null;
      created_resources: {
        pending: number;
        deleted: number;
        failed: number;
        failed_items: {
          location: string;
          last_error: string | null;
          operation: string;
        }[];
      };
    };
    RunList: {
      items: components["schemas"]["Run"][];
      available_modules: {
        name: string;
        risky: boolean;
      }[];
    };
    Finding: {
      /** Format: uuid */
      id: string;
      module: string;
      finding_type: string;
      rule: string | null;
      /** @enum {string} */
      severity: "critical" | "high" | "medium" | "low" | "info";
      title: string;
      /** @enum {string} */
      status: "new" | "persistent" | "regression" | "resolved" | "accepted";
      operation: {
        /** Format: uuid */
        id: string;
        method: string;
        path: string;
      } | null;
      identity: {
        /** Format: uuid */
        id: string;
        name: string;
        role: string;
      };
      first_run: number;
      last_run: number;
      occurrences: number;
      /** Format: date-time */
      detected_at: string;
      resolved_at: string | null;
      resolution_reason: string | null;
      dismissal: {
        reason: string;
        justification: string;
      } | null;
      owasp: string;
      cwe: string | null;
    };
    FindingList: {
      items: components["schemas"]["Finding"][];
      total: number;
      limit: number;
      offset: number;
    };
    FindingDetail: {
      /** Format: uuid */
      id: string;
      module: string;
      finding_type: string;
      rule: string | null;
      /** @enum {string} */
      severity: "critical" | "high" | "medium" | "low" | "info";
      title: string;
      /** @enum {string} */
      status: "new" | "persistent" | "regression" | "resolved" | "accepted";
      operation: {
        /** Format: uuid */
        id: string;
        method: string;
        path: string;
      } | null;
      identity: {
        /** Format: uuid */
        id: string;
        name: string;
        role: string;
      };
      first_run: number;
      last_run: number;
      occurrences: number;
      /** Format: date-time */
      detected_at: string;
      resolved_at: string | null;
      resolution_reason: string | null;
      dismissal: {
        reason: string;
        justification: string;
      } | null;
      owasp: string;
      cwe: string | null;
      catalog: {
        title: string;
        recommendation: string;
        references: unknown;
        gateway_mitigation: string | null;
      };
      occurrences_detail: {
        run: number;
        /** @enum {string} */
        severity: "critical" | "high" | "medium" | "low" | "info";
        explanation: string | null;
        evidence: unknown;
        /** Format: date-time */
        detected_at: string;
      }[];
      events: {
        from: string | null;
        to: string;
        reason: string;
        run: number | null;
        by_user: boolean;
        justification: string | null;
        /** Format: date-time */
        at: string;
      }[];
    };
    Matrix: {
      run: number;
      /** @enum {string} */
      status: "queued" | "running" | "completed" | "cancelled" | "failed";
      identities: {
        /** Format: uuid */
        id: string;
        name: string;
        role: string;
      }[];
      operations: {
        /** Format: uuid */
        id: string;
        method: string;
        path: string;
      }[];
      cells: {
        operation_id: string | null;
        /** Format: uuid */
        identity_id: string;
        module: string;
        variant: string | null;
        /** @enum {string} */
        verdict: "pass" | "fail" | "skipped" | "error";
        expected: string | null;
        observed: string | null;
      }[];
      totals: {
        pass: number;
        fail: number;
        skipped: number;
        error: number;
      };
    };
    Report: {
      /** Format: date-time */
      generated_at: string;
      project: {
        /** Format: uuid */
        id: string;
        name: string;
        base_url: string;
        is_lab: boolean;
      };
      run: {
        number: number;
        /** @enum {string} */
        status: "queued" | "running" | "completed" | "cancelled" | "failed";
        end_reason: string | null;
        modules: string[];
        limits: {
          [key: string]: unknown;
        };
        started_at: string | null;
        finished_at: string | null;
        requests_sent: number;
      };
      summary: {
        detected: number;
        by_severity: {
          critical: number;
          high: number;
          medium: number;
          low: number;
          info: number;
        };
        new: number;
        resolved_in_this_run: number;
        gateway_mitigable: number;
        code_fixes: number;
        coverage: {
          pass: number;
          fail: number;
          skipped: number;
          error: number;
        };
      };
      findings: {
        /** Format: uuid */
        id: string;
        module: string;
        finding_type: string;
        rule: string | null;
        /** @enum {string} */
        severity: "critical" | "high" | "medium" | "low" | "info";
        title: string;
        /** @enum {string} */
        status: "new" | "persistent" | "regression" | "resolved" | "accepted";
        accepted: string | null;
        operation: string | null;
        identity: string;
        owasp: string;
        cwe: string | null;
        category: string;
        recommendation: string;
        gateway_mitigation: string | null;
        new_in_this_run: boolean;
        evidence: unknown;
      }[];
      resolved: {
        /** Format: uuid */
        id: string;
        title: string;
        /** @enum {string} */
        severity: "critical" | "high" | "medium" | "low" | "info";
        finding_type: string;
        reason: string;
      }[];
    };
    PackageList: {
      items: {
        /** Format: uuid */
        id: string;
        run: number;
        mitigations: string[];
        findings: number;
        template_version: string;
        sha256: string;
        /** Format: date-time */
        created_at: string;
      }[];
    };
    AdminStats: {
      days: number;
      /** Format: date */
      since: string;
      totals: {
        new_users: number;
        deleted_accounts: number;
        projects_created: number;
        runs_started: number;
        runs_cancelled: number;
        runs_failed: number;
      };
      daily: ({
        /** Format: date */
        date: string;
      } & {
        [key: string]: unknown;
      })[];
      findings: {
        module: string;
        owasp: string;
        /** @enum {string} */
        severity: "critical" | "high" | "medium" | "low" | "info";
        detected: number;
        resolved: number;
        avg_days_to_resolve: number | null;
        regressions: number;
      }[];
      findings_by_week: {
        /** Format: date */
        week: string;
        detected: number;
      }[];
    };
    AuditLog: {
      items: {
        id: number;
        /** Format: date-time */
        created_at: string;
        event_type: string;
        user_id: string | null;
        project_id: string | null;
        ip_block: string | null;
        path: string | null;
        detail: {
          [key: string]: unknown;
        };
      }[];
      next_before_id: number | null;
    };
  };
  responses: never;
  parameters: never;
  requestBodies: never;
  headers: never;
  pathItems: never;
};
export type $defs = Record<string, never>;
export interface operations {
  getHealth: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Health"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  getReady: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Ready"];
        };
      };
      /** @description Error */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  getContract: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/yaml": unknown;
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  getContractJson: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": unknown;
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  getTerms: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Terms"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  register: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["RegisterIn"];
      };
    };
    responses: {
      /** @description OK */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["UserOut"];
        };
      };
      /** @description Error */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  login: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["LoginIn"];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["TokensOut"];
        };
      };
      /** @description Error */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  refreshTokens: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["RefreshIn"];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["TokensOut"];
        };
      };
      /** @description Error */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  logout: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["RefreshIn"];
      };
    };
    responses: {
      /** @description Sin contenido */
      204: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  getMe: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["UserOut"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  deleteAccount: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["DeleteAccountIn"];
      };
    };
    responses: {
      /** @description Sin contenido */
      204: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  updateMe: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["EmailIn"];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["UserOut"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  changePassword: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["PasswordChangeIn"];
      };
    };
    responses: {
      /** @description Sin contenido */
      204: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
      /** @description Error */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  acceptTerms: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["TermsIn"];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["UserOut"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  setupMfa: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["MfaSetup"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  activateMfa: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["MfaCodeIn"];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Message"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  disableMfa: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["MfaDisableIn"];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Message"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  listProjects: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ProjectList"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  createProject: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["ProjectIn"];
      };
    };
    responses: {
      /** @description OK */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Project"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  getProject: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        project_id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Project"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  deleteProject: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        project_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["ProjectDeleteIn"];
      };
    };
    responses: {
      /** @description Sin contenido */
      204: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  updateProject: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        project_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["ProjectPatch"];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Project"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  getVerification: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        project_id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["VerificationInstructions"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  checkVerification: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        project_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["VerificationCheckIn"];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Project"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  listContracts: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        project_id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ContractVersionList"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  importContract: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        project_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/yaml": string;
        "application/json": string;
      };
    };
    responses: {
      /** @description OK */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ContractImport"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  importContractFromUrl: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        project_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["ContractUrlIn"];
      };
    };
    responses: {
      /** @description OK */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ContractImport"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  getContractVersion: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        project_id: string;
        number: number;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ContractVersionDetail"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  getContractDocument: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        project_id: string;
        number: number;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/yaml": unknown;
          "application/json": unknown;
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  listOperations: {
    parameters: {
      query?: {
        include_retired?: "true" | "false" | "1" | "0";
      };
      header?: never;
      path: {
        project_id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["OperationList"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  updateOperations: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        project_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["OperationsBulkIn"];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["BulkUpdate"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  updateOperation: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        project_id: string;
        operation_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["OperationPatch"];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Operation"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  listIdentities: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        project_id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["IdentityList"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  createIdentity: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        project_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["IdentityIn"];
      };
    };
    responses: {
      /** @description OK */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Identity"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  deleteIdentity: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        project_id: string;
        identity_id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Sin contenido */
      204: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  updateIdentity: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        project_id: string;
        identity_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["IdentityPatch"];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Identity"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  testIdentity: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        project_id: string;
        identity_id: string;
      };
      cookie?: never;
    };
    requestBody?: {
      content: {
        "application/json": components["schemas"]["IdentityTestIn"];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["IdentityTest"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  listResources: {
    parameters: {
      query?: {
        identity_id?: string;
      };
      header?: never;
      path: {
        project_id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ResourceList"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  createResource: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        project_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["ResourceIn"];
      };
    };
    responses: {
      /** @description OK */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Resource"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  deleteResource: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        project_id: string;
        resource_id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Sin contenido */
      204: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  updateResource: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        project_id: string;
        resource_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["ResourcePatch"];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Resource"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  discoverResources: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        project_id: string;
      };
      cookie?: never;
    };
    requestBody?: {
      content: {
        "application/json": components["schemas"]["DiscoverIn"];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Discovery"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  listRuns: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        project_id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["RunList"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  createRun: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        project_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["RunIn"];
      };
    };
    responses: {
      /** @description OK */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Run"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  getRun: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        project_id: string;
        number: number;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["RunDetail"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  streamRunEvents: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        project_id: string;
        number: number;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "text/event-stream": string;
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error */
      429: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  cancelRun: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        project_id: string;
        number: number;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Run"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  repeatRun: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        project_id: string;
        number: number;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Run"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  getRunMatrix: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        project_id: string;
        number: number;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Matrix"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  listFindings: {
    parameters: {
      query?: {
        /** @description Lista separada por comas de estados */
        status?: string;
        /** @description Lista separada por comas */
        severity?: string;
        open?: "true" | "false";
        module?: string;
        operation_id?: string;
        identity_id?: string;
        limit?: number;
        offset?: number;
      };
      header?: never;
      path: {
        project_id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["FindingList"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  exportFindings: {
    parameters: {
      query?: {
        /** @description Lista separada por comas de estados */
        status?: string;
        /** @description Lista separada por comas */
        severity?: string;
        open?: "true" | "false";
        module?: string;
        operation_id?: string;
        identity_id?: string;
      };
      header?: never;
      path: {
        project_id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": string;
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  getFinding: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        project_id: string;
        finding_id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["FindingDetail"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  acceptFinding: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        project_id: string;
        finding_id: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["FindingAcceptIn"];
      };
    };
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["FindingDetail"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  revertFinding: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        project_id: string;
        finding_id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["FindingDetail"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  getRunReport: {
    parameters: {
      query?: {
        format?: "json" | "html" | "xlsx";
      };
      header?: never;
      path: {
        project_id: string;
        number: number;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Report"];
          "text/html": string;
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": string;
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  createProtectionPackage: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        project_id: string;
        number: number;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/zip": string;
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  listProtectionPackages: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        project_id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["PackageList"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  getAdminStats: {
    parameters: {
      query?: {
        days?: number;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["AdminStats"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
  listAuditLog: {
    parameters: {
      query?: {
        limit?: number;
        before_id?: number;
        event_type?: string;
        user_id?: string;
        since?: string;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description OK */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["AuditLog"];
        };
      };
      /** @description Sin sesión válida */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
      /** @description Error (problem+json con un code estable) */
      default: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": components["schemas"]["Problem"];
        };
      };
    };
  };
}
