var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// prisma/seed.ts
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import {
  PrismaClient,
  PublishStatus,
  AttributeType,
  BrandingStatus,
  StockMovementType
} from "@prisma/client";

// node_modules/zod/v3/external.js
var external_exports = {};
__export(external_exports, {
  BRAND: () => BRAND,
  DIRTY: () => DIRTY,
  EMPTY_PATH: () => EMPTY_PATH,
  INVALID: () => INVALID,
  NEVER: () => NEVER,
  OK: () => OK,
  ParseStatus: () => ParseStatus,
  Schema: () => ZodType,
  ZodAny: () => ZodAny,
  ZodArray: () => ZodArray,
  ZodBigInt: () => ZodBigInt,
  ZodBoolean: () => ZodBoolean,
  ZodBranded: () => ZodBranded,
  ZodCatch: () => ZodCatch,
  ZodDate: () => ZodDate,
  ZodDefault: () => ZodDefault,
  ZodDiscriminatedUnion: () => ZodDiscriminatedUnion,
  ZodEffects: () => ZodEffects,
  ZodEnum: () => ZodEnum,
  ZodError: () => ZodError,
  ZodFirstPartyTypeKind: () => ZodFirstPartyTypeKind,
  ZodFunction: () => ZodFunction,
  ZodIntersection: () => ZodIntersection,
  ZodIssueCode: () => ZodIssueCode,
  ZodLazy: () => ZodLazy,
  ZodLiteral: () => ZodLiteral,
  ZodMap: () => ZodMap,
  ZodNaN: () => ZodNaN,
  ZodNativeEnum: () => ZodNativeEnum,
  ZodNever: () => ZodNever,
  ZodNull: () => ZodNull,
  ZodNullable: () => ZodNullable,
  ZodNumber: () => ZodNumber,
  ZodObject: () => ZodObject,
  ZodOptional: () => ZodOptional,
  ZodParsedType: () => ZodParsedType,
  ZodPipeline: () => ZodPipeline,
  ZodPromise: () => ZodPromise,
  ZodReadonly: () => ZodReadonly,
  ZodRecord: () => ZodRecord,
  ZodSchema: () => ZodType,
  ZodSet: () => ZodSet,
  ZodString: () => ZodString,
  ZodSymbol: () => ZodSymbol,
  ZodTransformer: () => ZodEffects,
  ZodTuple: () => ZodTuple,
  ZodType: () => ZodType,
  ZodUndefined: () => ZodUndefined,
  ZodUnion: () => ZodUnion,
  ZodUnknown: () => ZodUnknown,
  ZodVoid: () => ZodVoid,
  addIssueToContext: () => addIssueToContext,
  any: () => anyType,
  array: () => arrayType,
  bigint: () => bigIntType,
  boolean: () => booleanType,
  coerce: () => coerce,
  custom: () => custom,
  date: () => dateType,
  datetimeRegex: () => datetimeRegex,
  defaultErrorMap: () => en_default,
  discriminatedUnion: () => discriminatedUnionType,
  effect: () => effectsType,
  enum: () => enumType,
  function: () => functionType,
  getErrorMap: () => getErrorMap,
  getParsedType: () => getParsedType,
  instanceof: () => instanceOfType,
  intersection: () => intersectionType,
  isAborted: () => isAborted,
  isAsync: () => isAsync,
  isDirty: () => isDirty,
  isValid: () => isValid,
  late: () => late,
  lazy: () => lazyType,
  literal: () => literalType,
  makeIssue: () => makeIssue,
  map: () => mapType,
  nan: () => nanType,
  nativeEnum: () => nativeEnumType,
  never: () => neverType,
  null: () => nullType,
  nullable: () => nullableType,
  number: () => numberType,
  object: () => objectType,
  objectUtil: () => objectUtil,
  oboolean: () => oboolean,
  onumber: () => onumber,
  optional: () => optionalType,
  ostring: () => ostring,
  pipeline: () => pipelineType,
  preprocess: () => preprocessType,
  promise: () => promiseType,
  quotelessJson: () => quotelessJson,
  record: () => recordType,
  set: () => setType,
  setErrorMap: () => setErrorMap,
  strictObject: () => strictObjectType,
  string: () => stringType,
  symbol: () => symbolType,
  transformer: () => effectsType,
  tuple: () => tupleType,
  undefined: () => undefinedType,
  union: () => unionType,
  unknown: () => unknownType,
  util: () => util,
  void: () => voidType
});

// node_modules/zod/v3/helpers/util.js
var util;
(function(util2) {
  util2.assertEqual = (_) => {
  };
  function assertIs(_arg) {
  }
  util2.assertIs = assertIs;
  function assertNever(_x) {
    throw new Error();
  }
  util2.assertNever = assertNever;
  util2.arrayToEnum = (items) => {
    const obj = {};
    for (const item of items) {
      obj[item] = item;
    }
    return obj;
  };
  util2.getValidEnumValues = (obj) => {
    const validKeys = util2.objectKeys(obj).filter((k) => typeof obj[obj[k]] !== "number");
    const filtered = {};
    for (const k of validKeys) {
      filtered[k] = obj[k];
    }
    return util2.objectValues(filtered);
  };
  util2.objectValues = (obj) => {
    return util2.objectKeys(obj).map(function(e) {
      return obj[e];
    });
  };
  util2.objectKeys = typeof Object.keys === "function" ? (obj) => Object.keys(obj) : (object) => {
    const keys = [];
    for (const key in object) {
      if (Object.prototype.hasOwnProperty.call(object, key)) {
        keys.push(key);
      }
    }
    return keys;
  };
  util2.find = (arr, checker) => {
    for (const item of arr) {
      if (checker(item))
        return item;
    }
    return void 0;
  };
  util2.isInteger = typeof Number.isInteger === "function" ? (val) => Number.isInteger(val) : (val) => typeof val === "number" && Number.isFinite(val) && Math.floor(val) === val;
  function joinValues(array, separator = " | ") {
    return array.map((val) => typeof val === "string" ? `'${val}'` : val).join(separator);
  }
  util2.joinValues = joinValues;
  util2.jsonStringifyReplacer = (_, value) => {
    if (typeof value === "bigint") {
      return value.toString();
    }
    return value;
  };
})(util || (util = {}));
var objectUtil;
(function(objectUtil2) {
  objectUtil2.mergeShapes = (first, second) => {
    return {
      ...first,
      ...second
      // second overwrites first
    };
  };
})(objectUtil || (objectUtil = {}));
var ZodParsedType = util.arrayToEnum([
  "string",
  "nan",
  "number",
  "integer",
  "float",
  "boolean",
  "date",
  "bigint",
  "symbol",
  "function",
  "undefined",
  "null",
  "array",
  "object",
  "unknown",
  "promise",
  "void",
  "never",
  "map",
  "set"
]);
var getParsedType = (data) => {
  const t = typeof data;
  switch (t) {
    case "undefined":
      return ZodParsedType.undefined;
    case "string":
      return ZodParsedType.string;
    case "number":
      return Number.isNaN(data) ? ZodParsedType.nan : ZodParsedType.number;
    case "boolean":
      return ZodParsedType.boolean;
    case "function":
      return ZodParsedType.function;
    case "bigint":
      return ZodParsedType.bigint;
    case "symbol":
      return ZodParsedType.symbol;
    case "object":
      if (Array.isArray(data)) {
        return ZodParsedType.array;
      }
      if (data === null) {
        return ZodParsedType.null;
      }
      if (data.then && typeof data.then === "function" && data.catch && typeof data.catch === "function") {
        return ZodParsedType.promise;
      }
      if (typeof Map !== "undefined" && data instanceof Map) {
        return ZodParsedType.map;
      }
      if (typeof Set !== "undefined" && data instanceof Set) {
        return ZodParsedType.set;
      }
      if (typeof Date !== "undefined" && data instanceof Date) {
        return ZodParsedType.date;
      }
      return ZodParsedType.object;
    default:
      return ZodParsedType.unknown;
  }
};

// node_modules/zod/v3/ZodError.js
var ZodIssueCode = util.arrayToEnum([
  "invalid_type",
  "invalid_literal",
  "custom",
  "invalid_union",
  "invalid_union_discriminator",
  "invalid_enum_value",
  "unrecognized_keys",
  "invalid_arguments",
  "invalid_return_type",
  "invalid_date",
  "invalid_string",
  "too_small",
  "too_big",
  "invalid_intersection_types",
  "not_multiple_of",
  "not_finite"
]);
var quotelessJson = (obj) => {
  const json = JSON.stringify(obj, null, 2);
  return json.replace(/"([^"]+)":/g, "$1:");
};
var ZodError = class _ZodError extends Error {
  get errors() {
    return this.issues;
  }
  constructor(issues) {
    super();
    this.issues = [];
    this.addIssue = (sub) => {
      this.issues = [...this.issues, sub];
    };
    this.addIssues = (subs = []) => {
      this.issues = [...this.issues, ...subs];
    };
    const actualProto = new.target.prototype;
    if (Object.setPrototypeOf) {
      Object.setPrototypeOf(this, actualProto);
    } else {
      this.__proto__ = actualProto;
    }
    this.name = "ZodError";
    this.issues = issues;
  }
  format(_mapper) {
    const mapper = _mapper || function(issue) {
      return issue.message;
    };
    const fieldErrors = { _errors: [] };
    const processError = (error) => {
      for (const issue of error.issues) {
        if (issue.code === "invalid_union") {
          issue.unionErrors.map(processError);
        } else if (issue.code === "invalid_return_type") {
          processError(issue.returnTypeError);
        } else if (issue.code === "invalid_arguments") {
          processError(issue.argumentsError);
        } else if (issue.path.length === 0) {
          fieldErrors._errors.push(mapper(issue));
        } else {
          let curr = fieldErrors;
          let i = 0;
          while (i < issue.path.length) {
            const el = issue.path[i];
            const terminal = i === issue.path.length - 1;
            if (!terminal) {
              curr[el] = curr[el] || { _errors: [] };
            } else {
              curr[el] = curr[el] || { _errors: [] };
              curr[el]._errors.push(mapper(issue));
            }
            curr = curr[el];
            i++;
          }
        }
      }
    };
    processError(this);
    return fieldErrors;
  }
  static assert(value) {
    if (!(value instanceof _ZodError)) {
      throw new Error(`Not a ZodError: ${value}`);
    }
  }
  toString() {
    return this.message;
  }
  get message() {
    return JSON.stringify(this.issues, util.jsonStringifyReplacer, 2);
  }
  get isEmpty() {
    return this.issues.length === 0;
  }
  flatten(mapper = (issue) => issue.message) {
    const fieldErrors = {};
    const formErrors = [];
    for (const sub of this.issues) {
      if (sub.path.length > 0) {
        const firstEl = sub.path[0];
        fieldErrors[firstEl] = fieldErrors[firstEl] || [];
        fieldErrors[firstEl].push(mapper(sub));
      } else {
        formErrors.push(mapper(sub));
      }
    }
    return { formErrors, fieldErrors };
  }
  get formErrors() {
    return this.flatten();
  }
};
ZodError.create = (issues) => {
  const error = new ZodError(issues);
  return error;
};

// node_modules/zod/v3/locales/en.js
var errorMap = (issue, _ctx) => {
  let message;
  switch (issue.code) {
    case ZodIssueCode.invalid_type:
      if (issue.received === ZodParsedType.undefined) {
        message = "Required";
      } else {
        message = `Expected ${issue.expected}, received ${issue.received}`;
      }
      break;
    case ZodIssueCode.invalid_literal:
      message = `Invalid literal value, expected ${JSON.stringify(issue.expected, util.jsonStringifyReplacer)}`;
      break;
    case ZodIssueCode.unrecognized_keys:
      message = `Unrecognized key(s) in object: ${util.joinValues(issue.keys, ", ")}`;
      break;
    case ZodIssueCode.invalid_union:
      message = `Invalid input`;
      break;
    case ZodIssueCode.invalid_union_discriminator:
      message = `Invalid discriminator value. Expected ${util.joinValues(issue.options)}`;
      break;
    case ZodIssueCode.invalid_enum_value:
      message = `Invalid enum value. Expected ${util.joinValues(issue.options)}, received '${issue.received}'`;
      break;
    case ZodIssueCode.invalid_arguments:
      message = `Invalid function arguments`;
      break;
    case ZodIssueCode.invalid_return_type:
      message = `Invalid function return type`;
      break;
    case ZodIssueCode.invalid_date:
      message = `Invalid date`;
      break;
    case ZodIssueCode.invalid_string:
      if (typeof issue.validation === "object") {
        if ("includes" in issue.validation) {
          message = `Invalid input: must include "${issue.validation.includes}"`;
          if (typeof issue.validation.position === "number") {
            message = `${message} at one or more positions greater than or equal to ${issue.validation.position}`;
          }
        } else if ("startsWith" in issue.validation) {
          message = `Invalid input: must start with "${issue.validation.startsWith}"`;
        } else if ("endsWith" in issue.validation) {
          message = `Invalid input: must end with "${issue.validation.endsWith}"`;
        } else {
          util.assertNever(issue.validation);
        }
      } else if (issue.validation !== "regex") {
        message = `Invalid ${issue.validation}`;
      } else {
        message = "Invalid";
      }
      break;
    case ZodIssueCode.too_small:
      if (issue.type === "array")
        message = `Array must contain ${issue.exact ? "exactly" : issue.inclusive ? `at least` : `more than`} ${issue.minimum} element(s)`;
      else if (issue.type === "string")
        message = `String must contain ${issue.exact ? "exactly" : issue.inclusive ? `at least` : `over`} ${issue.minimum} character(s)`;
      else if (issue.type === "number")
        message = `Number must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${issue.minimum}`;
      else if (issue.type === "bigint")
        message = `Number must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${issue.minimum}`;
      else if (issue.type === "date")
        message = `Date must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${new Date(Number(issue.minimum))}`;
      else
        message = "Invalid input";
      break;
    case ZodIssueCode.too_big:
      if (issue.type === "array")
        message = `Array must contain ${issue.exact ? `exactly` : issue.inclusive ? `at most` : `less than`} ${issue.maximum} element(s)`;
      else if (issue.type === "string")
        message = `String must contain ${issue.exact ? `exactly` : issue.inclusive ? `at most` : `under`} ${issue.maximum} character(s)`;
      else if (issue.type === "number")
        message = `Number must be ${issue.exact ? `exactly` : issue.inclusive ? `less than or equal to` : `less than`} ${issue.maximum}`;
      else if (issue.type === "bigint")
        message = `BigInt must be ${issue.exact ? `exactly` : issue.inclusive ? `less than or equal to` : `less than`} ${issue.maximum}`;
      else if (issue.type === "date")
        message = `Date must be ${issue.exact ? `exactly` : issue.inclusive ? `smaller than or equal to` : `smaller than`} ${new Date(Number(issue.maximum))}`;
      else
        message = "Invalid input";
      break;
    case ZodIssueCode.custom:
      message = `Invalid input`;
      break;
    case ZodIssueCode.invalid_intersection_types:
      message = `Intersection results could not be merged`;
      break;
    case ZodIssueCode.not_multiple_of:
      message = `Number must be a multiple of ${issue.multipleOf}`;
      break;
    case ZodIssueCode.not_finite:
      message = "Number must be finite";
      break;
    default:
      message = _ctx.defaultError;
      util.assertNever(issue);
  }
  return { message };
};
var en_default = errorMap;

// node_modules/zod/v3/errors.js
var overrideErrorMap = en_default;
function setErrorMap(map) {
  overrideErrorMap = map;
}
function getErrorMap() {
  return overrideErrorMap;
}

// node_modules/zod/v3/helpers/parseUtil.js
var makeIssue = (params) => {
  const { data, path, errorMaps, issueData } = params;
  const fullPath = [...path, ...issueData.path || []];
  const fullIssue = {
    ...issueData,
    path: fullPath
  };
  if (issueData.message !== void 0) {
    return {
      ...issueData,
      path: fullPath,
      message: issueData.message
    };
  }
  let errorMessage = "";
  const maps = errorMaps.filter((m) => !!m).slice().reverse();
  for (const map of maps) {
    errorMessage = map(fullIssue, { data, defaultError: errorMessage }).message;
  }
  return {
    ...issueData,
    path: fullPath,
    message: errorMessage
  };
};
var EMPTY_PATH = [];
function addIssueToContext(ctx, issueData) {
  const overrideMap = getErrorMap();
  const issue = makeIssue({
    issueData,
    data: ctx.data,
    path: ctx.path,
    errorMaps: [
      ctx.common.contextualErrorMap,
      // contextual error map is first priority
      ctx.schemaErrorMap,
      // then schema-bound map if available
      overrideMap,
      // then global override map
      overrideMap === en_default ? void 0 : en_default
      // then global default map
    ].filter((x) => !!x)
  });
  ctx.common.issues.push(issue);
}
var ParseStatus = class _ParseStatus {
  constructor() {
    this.value = "valid";
  }
  dirty() {
    if (this.value === "valid")
      this.value = "dirty";
  }
  abort() {
    if (this.value !== "aborted")
      this.value = "aborted";
  }
  static mergeArray(status, results) {
    const arrayValue = [];
    for (const s of results) {
      if (s.status === "aborted")
        return INVALID;
      if (s.status === "dirty")
        status.dirty();
      arrayValue.push(s.value);
    }
    return { status: status.value, value: arrayValue };
  }
  static async mergeObjectAsync(status, pairs) {
    const syncPairs = [];
    for (const pair of pairs) {
      const key = await pair.key;
      const value = await pair.value;
      syncPairs.push({
        key,
        value
      });
    }
    return _ParseStatus.mergeObjectSync(status, syncPairs);
  }
  static mergeObjectSync(status, pairs) {
    const finalObject = {};
    for (const pair of pairs) {
      const { key, value } = pair;
      if (key.status === "aborted")
        return INVALID;
      if (value.status === "aborted")
        return INVALID;
      if (key.status === "dirty")
        status.dirty();
      if (value.status === "dirty")
        status.dirty();
      if (key.value !== "__proto__" && (typeof value.value !== "undefined" || pair.alwaysSet)) {
        finalObject[key.value] = value.value;
      }
    }
    return { status: status.value, value: finalObject };
  }
};
var INVALID = Object.freeze({
  status: "aborted"
});
var DIRTY = (value) => ({ status: "dirty", value });
var OK = (value) => ({ status: "valid", value });
var isAborted = (x) => x.status === "aborted";
var isDirty = (x) => x.status === "dirty";
var isValid = (x) => x.status === "valid";
var isAsync = (x) => typeof Promise !== "undefined" && x instanceof Promise;

// node_modules/zod/v3/helpers/errorUtil.js
var errorUtil;
(function(errorUtil2) {
  errorUtil2.errToObj = (message) => typeof message === "string" ? { message } : message || {};
  errorUtil2.toString = (message) => typeof message === "string" ? message : message?.message;
})(errorUtil || (errorUtil = {}));

// node_modules/zod/v3/types.js
var ParseInputLazyPath = class {
  constructor(parent, value, path, key) {
    this._cachedPath = [];
    this.parent = parent;
    this.data = value;
    this._path = path;
    this._key = key;
  }
  get path() {
    if (!this._cachedPath.length) {
      if (Array.isArray(this._key)) {
        this._cachedPath.push(...this._path, ...this._key);
      } else {
        this._cachedPath.push(...this._path, this._key);
      }
    }
    return this._cachedPath;
  }
};
var handleResult = (ctx, result) => {
  if (isValid(result)) {
    return { success: true, data: result.value };
  } else {
    if (!ctx.common.issues.length) {
      throw new Error("Validation failed but no issues detected.");
    }
    return {
      success: false,
      get error() {
        if (this._error)
          return this._error;
        const error = new ZodError(ctx.common.issues);
        this._error = error;
        return this._error;
      }
    };
  }
};
function processCreateParams(params) {
  if (!params)
    return {};
  const { errorMap: errorMap2, invalid_type_error, required_error, description } = params;
  if (errorMap2 && (invalid_type_error || required_error)) {
    throw new Error(`Can't use "invalid_type_error" or "required_error" in conjunction with custom error map.`);
  }
  if (errorMap2)
    return { errorMap: errorMap2, description };
  const customMap = (iss, ctx) => {
    const { message } = params;
    if (iss.code === "invalid_enum_value") {
      return { message: message ?? ctx.defaultError };
    }
    if (typeof ctx.data === "undefined") {
      return { message: message ?? required_error ?? ctx.defaultError };
    }
    if (iss.code !== "invalid_type")
      return { message: ctx.defaultError };
    return { message: message ?? invalid_type_error ?? ctx.defaultError };
  };
  return { errorMap: customMap, description };
}
var ZodType = class {
  get description() {
    return this._def.description;
  }
  _getType(input) {
    return getParsedType(input.data);
  }
  _getOrReturnCtx(input, ctx) {
    return ctx || {
      common: input.parent.common,
      data: input.data,
      parsedType: getParsedType(input.data),
      schemaErrorMap: this._def.errorMap,
      path: input.path,
      parent: input.parent
    };
  }
  _processInputParams(input) {
    return {
      status: new ParseStatus(),
      ctx: {
        common: input.parent.common,
        data: input.data,
        parsedType: getParsedType(input.data),
        schemaErrorMap: this._def.errorMap,
        path: input.path,
        parent: input.parent
      }
    };
  }
  _parseSync(input) {
    const result = this._parse(input);
    if (isAsync(result)) {
      throw new Error("Synchronous parse encountered promise.");
    }
    return result;
  }
  _parseAsync(input) {
    const result = this._parse(input);
    return Promise.resolve(result);
  }
  parse(data, params) {
    const result = this.safeParse(data, params);
    if (result.success)
      return result.data;
    throw result.error;
  }
  safeParse(data, params) {
    const ctx = {
      common: {
        issues: [],
        async: params?.async ?? false,
        contextualErrorMap: params?.errorMap
      },
      path: params?.path || [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    const result = this._parseSync({ data, path: ctx.path, parent: ctx });
    return handleResult(ctx, result);
  }
  "~validate"(data) {
    const ctx = {
      common: {
        issues: [],
        async: !!this["~standard"].async
      },
      path: [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    if (!this["~standard"].async) {
      try {
        const result = this._parseSync({ data, path: [], parent: ctx });
        return isValid(result) ? {
          value: result.value
        } : {
          issues: ctx.common.issues
        };
      } catch (err) {
        if (err?.message?.toLowerCase()?.includes("encountered")) {
          this["~standard"].async = true;
        }
        ctx.common = {
          issues: [],
          async: true
        };
      }
    }
    return this._parseAsync({ data, path: [], parent: ctx }).then((result) => isValid(result) ? {
      value: result.value
    } : {
      issues: ctx.common.issues
    });
  }
  async parseAsync(data, params) {
    const result = await this.safeParseAsync(data, params);
    if (result.success)
      return result.data;
    throw result.error;
  }
  async safeParseAsync(data, params) {
    const ctx = {
      common: {
        issues: [],
        contextualErrorMap: params?.errorMap,
        async: true
      },
      path: params?.path || [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    const maybeAsyncResult = this._parse({ data, path: ctx.path, parent: ctx });
    const result = await (isAsync(maybeAsyncResult) ? maybeAsyncResult : Promise.resolve(maybeAsyncResult));
    return handleResult(ctx, result);
  }
  refine(check, message) {
    const getIssueProperties = (val) => {
      if (typeof message === "string" || typeof message === "undefined") {
        return { message };
      } else if (typeof message === "function") {
        return message(val);
      } else {
        return message;
      }
    };
    return this._refinement((val, ctx) => {
      const result = check(val);
      const setError = () => ctx.addIssue({
        code: ZodIssueCode.custom,
        ...getIssueProperties(val)
      });
      if (typeof Promise !== "undefined" && result instanceof Promise) {
        return result.then((data) => {
          if (!data) {
            setError();
            return false;
          } else {
            return true;
          }
        });
      }
      if (!result) {
        setError();
        return false;
      } else {
        return true;
      }
    });
  }
  refinement(check, refinementData) {
    return this._refinement((val, ctx) => {
      if (!check(val)) {
        ctx.addIssue(typeof refinementData === "function" ? refinementData(val, ctx) : refinementData);
        return false;
      } else {
        return true;
      }
    });
  }
  _refinement(refinement) {
    return new ZodEffects({
      schema: this,
      typeName: ZodFirstPartyTypeKind.ZodEffects,
      effect: { type: "refinement", refinement }
    });
  }
  superRefine(refinement) {
    return this._refinement(refinement);
  }
  constructor(def) {
    this.spa = this.safeParseAsync;
    this._def = def;
    this.parse = this.parse.bind(this);
    this.safeParse = this.safeParse.bind(this);
    this.parseAsync = this.parseAsync.bind(this);
    this.safeParseAsync = this.safeParseAsync.bind(this);
    this.spa = this.spa.bind(this);
    this.refine = this.refine.bind(this);
    this.refinement = this.refinement.bind(this);
    this.superRefine = this.superRefine.bind(this);
    this.optional = this.optional.bind(this);
    this.nullable = this.nullable.bind(this);
    this.nullish = this.nullish.bind(this);
    this.array = this.array.bind(this);
    this.promise = this.promise.bind(this);
    this.or = this.or.bind(this);
    this.and = this.and.bind(this);
    this.transform = this.transform.bind(this);
    this.brand = this.brand.bind(this);
    this.default = this.default.bind(this);
    this.catch = this.catch.bind(this);
    this.describe = this.describe.bind(this);
    this.pipe = this.pipe.bind(this);
    this.readonly = this.readonly.bind(this);
    this.isNullable = this.isNullable.bind(this);
    this.isOptional = this.isOptional.bind(this);
    this["~standard"] = {
      version: 1,
      vendor: "zod",
      validate: (data) => this["~validate"](data)
    };
  }
  optional() {
    return ZodOptional.create(this, this._def);
  }
  nullable() {
    return ZodNullable.create(this, this._def);
  }
  nullish() {
    return this.nullable().optional();
  }
  array() {
    return ZodArray.create(this);
  }
  promise() {
    return ZodPromise.create(this, this._def);
  }
  or(option) {
    return ZodUnion.create([this, option], this._def);
  }
  and(incoming) {
    return ZodIntersection.create(this, incoming, this._def);
  }
  transform(transform) {
    return new ZodEffects({
      ...processCreateParams(this._def),
      schema: this,
      typeName: ZodFirstPartyTypeKind.ZodEffects,
      effect: { type: "transform", transform }
    });
  }
  default(def) {
    const defaultValueFunc = typeof def === "function" ? def : () => def;
    return new ZodDefault({
      ...processCreateParams(this._def),
      innerType: this,
      defaultValue: defaultValueFunc,
      typeName: ZodFirstPartyTypeKind.ZodDefault
    });
  }
  brand() {
    return new ZodBranded({
      typeName: ZodFirstPartyTypeKind.ZodBranded,
      type: this,
      ...processCreateParams(this._def)
    });
  }
  catch(def) {
    const catchValueFunc = typeof def === "function" ? def : () => def;
    return new ZodCatch({
      ...processCreateParams(this._def),
      innerType: this,
      catchValue: catchValueFunc,
      typeName: ZodFirstPartyTypeKind.ZodCatch
    });
  }
  describe(description) {
    const This = this.constructor;
    return new This({
      ...this._def,
      description
    });
  }
  pipe(target) {
    return ZodPipeline.create(this, target);
  }
  readonly() {
    return ZodReadonly.create(this);
  }
  isOptional() {
    return this.safeParse(void 0).success;
  }
  isNullable() {
    return this.safeParse(null).success;
  }
};
var cuidRegex = /^c[^\s-]{8,}$/i;
var cuid2Regex = /^[0-9a-z]+$/;
var ulidRegex = /^[0-9A-HJKMNP-TV-Z]{26}$/i;
var uuidRegex = /^[0-9a-fA-F]{8}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{12}$/i;
var nanoidRegex = /^[a-z0-9_-]{21}$/i;
var jwtRegex = /^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]*$/;
var durationRegex = /^[-+]?P(?!$)(?:(?:[-+]?\d+Y)|(?:[-+]?\d+[.,]\d+Y$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:(?:[-+]?\d+W)|(?:[-+]?\d+[.,]\d+W$))?(?:(?:[-+]?\d+D)|(?:[-+]?\d+[.,]\d+D$))?(?:T(?=[\d+-])(?:(?:[-+]?\d+H)|(?:[-+]?\d+[.,]\d+H$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:[-+]?\d+(?:[.,]\d+)?S)?)??$/;
var emailRegex = /^(?!\.)(?!.*\.\.)([A-Z0-9_'+\-\.]*)[A-Z0-9_+-]@([A-Z0-9][A-Z0-9\-]*\.)+[A-Z]{2,}$/i;
var _emojiRegex = `^(\\p{Extended_Pictographic}|\\p{Emoji_Component})+$`;
var emojiRegex;
var ipv4Regex = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/;
var ipv4CidrRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/(3[0-2]|[12]?[0-9])$/;
var ipv6Regex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))$/;
var ipv6CidrRegex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/;
var base64Regex = /^([0-9a-zA-Z+/]{4})*(([0-9a-zA-Z+/]{2}==)|([0-9a-zA-Z+/]{3}=))?$/;
var base64urlRegex = /^([0-9a-zA-Z-_]{4})*(([0-9a-zA-Z-_]{2}(==)?)|([0-9a-zA-Z-_]{3}(=)?))?$/;
var dateRegexSource = `((\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-((0[13578]|1[02])-(0[1-9]|[12]\\d|3[01])|(0[469]|11)-(0[1-9]|[12]\\d|30)|(02)-(0[1-9]|1\\d|2[0-8])))`;
var dateRegex = new RegExp(`^${dateRegexSource}$`);
function timeRegexSource(args) {
  let secondsRegexSource = `[0-5]\\d`;
  if (args.precision) {
    secondsRegexSource = `${secondsRegexSource}\\.\\d{${args.precision}}`;
  } else if (args.precision == null) {
    secondsRegexSource = `${secondsRegexSource}(\\.\\d+)?`;
  }
  const secondsQuantifier = args.precision ? "+" : "?";
  return `([01]\\d|2[0-3]):[0-5]\\d(:${secondsRegexSource})${secondsQuantifier}`;
}
function timeRegex(args) {
  return new RegExp(`^${timeRegexSource(args)}$`);
}
function datetimeRegex(args) {
  let regex = `${dateRegexSource}T${timeRegexSource(args)}`;
  const opts = [];
  opts.push(args.local ? `Z?` : `Z`);
  if (args.offset)
    opts.push(`([+-]\\d{2}:?\\d{2})`);
  regex = `${regex}(${opts.join("|")})`;
  return new RegExp(`^${regex}$`);
}
function isValidIP(ip, version) {
  if ((version === "v4" || !version) && ipv4Regex.test(ip)) {
    return true;
  }
  if ((version === "v6" || !version) && ipv6Regex.test(ip)) {
    return true;
  }
  return false;
}
function isValidJWT(jwt, alg) {
  if (!jwtRegex.test(jwt))
    return false;
  try {
    const [header] = jwt.split(".");
    if (!header)
      return false;
    const base64 = header.replace(/-/g, "+").replace(/_/g, "/").padEnd(header.length + (4 - header.length % 4) % 4, "=");
    const decoded = JSON.parse(atob(base64));
    if (typeof decoded !== "object" || decoded === null)
      return false;
    if ("typ" in decoded && decoded?.typ !== "JWT")
      return false;
    if (!decoded.alg)
      return false;
    if (alg && decoded.alg !== alg)
      return false;
    return true;
  } catch {
    return false;
  }
}
function isValidCidr(ip, version) {
  if ((version === "v4" || !version) && ipv4CidrRegex.test(ip)) {
    return true;
  }
  if ((version === "v6" || !version) && ipv6CidrRegex.test(ip)) {
    return true;
  }
  return false;
}
var ZodString = class _ZodString extends ZodType {
  _parse(input) {
    if (this._def.coerce) {
      input.data = String(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.string) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.string,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    const status = new ParseStatus();
    let ctx = void 0;
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        if (input.data.length < check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            minimum: check.value,
            type: "string",
            inclusive: true,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        if (input.data.length > check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            maximum: check.value,
            type: "string",
            inclusive: true,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "length") {
        const tooBig = input.data.length > check.value;
        const tooSmall = input.data.length < check.value;
        if (tooBig || tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          if (tooBig) {
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_big,
              maximum: check.value,
              type: "string",
              inclusive: true,
              exact: true,
              message: check.message
            });
          } else if (tooSmall) {
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_small,
              minimum: check.value,
              type: "string",
              inclusive: true,
              exact: true,
              message: check.message
            });
          }
          status.dirty();
        }
      } else if (check.kind === "email") {
        if (!emailRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "email",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "emoji") {
        if (!emojiRegex) {
          emojiRegex = new RegExp(_emojiRegex, "u");
        }
        if (!emojiRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "emoji",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "uuid") {
        if (!uuidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "uuid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "nanoid") {
        if (!nanoidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "nanoid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cuid") {
        if (!cuidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cuid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cuid2") {
        if (!cuid2Regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cuid2",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "ulid") {
        if (!ulidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "ulid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "url") {
        try {
          new URL(input.data);
        } catch {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "url",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "regex") {
        check.regex.lastIndex = 0;
        const testResult = check.regex.test(input.data);
        if (!testResult) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "regex",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "trim") {
        input.data = input.data.trim();
      } else if (check.kind === "includes") {
        if (!input.data.includes(check.value, check.position)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { includes: check.value, position: check.position },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "toLowerCase") {
        input.data = input.data.toLowerCase();
      } else if (check.kind === "toUpperCase") {
        input.data = input.data.toUpperCase();
      } else if (check.kind === "startsWith") {
        if (!input.data.startsWith(check.value)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { startsWith: check.value },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "endsWith") {
        if (!input.data.endsWith(check.value)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { endsWith: check.value },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "datetime") {
        const regex = datetimeRegex(check);
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "datetime",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "date") {
        const regex = dateRegex;
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "date",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "time") {
        const regex = timeRegex(check);
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "time",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "duration") {
        if (!durationRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "duration",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "ip") {
        if (!isValidIP(input.data, check.version)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "ip",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "jwt") {
        if (!isValidJWT(input.data, check.alg)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "jwt",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cidr") {
        if (!isValidCidr(input.data, check.version)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cidr",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "base64") {
        if (!base64Regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "base64",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "base64url") {
        if (!base64urlRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "base64url",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  _regex(regex, validation, message) {
    return this.refinement((data) => regex.test(data), {
      validation,
      code: ZodIssueCode.invalid_string,
      ...errorUtil.errToObj(message)
    });
  }
  _addCheck(check) {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  email(message) {
    return this._addCheck({ kind: "email", ...errorUtil.errToObj(message) });
  }
  url(message) {
    return this._addCheck({ kind: "url", ...errorUtil.errToObj(message) });
  }
  emoji(message) {
    return this._addCheck({ kind: "emoji", ...errorUtil.errToObj(message) });
  }
  uuid(message) {
    return this._addCheck({ kind: "uuid", ...errorUtil.errToObj(message) });
  }
  nanoid(message) {
    return this._addCheck({ kind: "nanoid", ...errorUtil.errToObj(message) });
  }
  cuid(message) {
    return this._addCheck({ kind: "cuid", ...errorUtil.errToObj(message) });
  }
  cuid2(message) {
    return this._addCheck({ kind: "cuid2", ...errorUtil.errToObj(message) });
  }
  ulid(message) {
    return this._addCheck({ kind: "ulid", ...errorUtil.errToObj(message) });
  }
  base64(message) {
    return this._addCheck({ kind: "base64", ...errorUtil.errToObj(message) });
  }
  base64url(message) {
    return this._addCheck({
      kind: "base64url",
      ...errorUtil.errToObj(message)
    });
  }
  jwt(options) {
    return this._addCheck({ kind: "jwt", ...errorUtil.errToObj(options) });
  }
  ip(options) {
    return this._addCheck({ kind: "ip", ...errorUtil.errToObj(options) });
  }
  cidr(options) {
    return this._addCheck({ kind: "cidr", ...errorUtil.errToObj(options) });
  }
  datetime(options) {
    if (typeof options === "string") {
      return this._addCheck({
        kind: "datetime",
        precision: null,
        offset: false,
        local: false,
        message: options
      });
    }
    return this._addCheck({
      kind: "datetime",
      precision: typeof options?.precision === "undefined" ? null : options?.precision,
      offset: options?.offset ?? false,
      local: options?.local ?? false,
      ...errorUtil.errToObj(options?.message)
    });
  }
  date(message) {
    return this._addCheck({ kind: "date", message });
  }
  time(options) {
    if (typeof options === "string") {
      return this._addCheck({
        kind: "time",
        precision: null,
        message: options
      });
    }
    return this._addCheck({
      kind: "time",
      precision: typeof options?.precision === "undefined" ? null : options?.precision,
      ...errorUtil.errToObj(options?.message)
    });
  }
  duration(message) {
    return this._addCheck({ kind: "duration", ...errorUtil.errToObj(message) });
  }
  regex(regex, message) {
    return this._addCheck({
      kind: "regex",
      regex,
      ...errorUtil.errToObj(message)
    });
  }
  includes(value, options) {
    return this._addCheck({
      kind: "includes",
      value,
      position: options?.position,
      ...errorUtil.errToObj(options?.message)
    });
  }
  startsWith(value, message) {
    return this._addCheck({
      kind: "startsWith",
      value,
      ...errorUtil.errToObj(message)
    });
  }
  endsWith(value, message) {
    return this._addCheck({
      kind: "endsWith",
      value,
      ...errorUtil.errToObj(message)
    });
  }
  min(minLength, message) {
    return this._addCheck({
      kind: "min",
      value: minLength,
      ...errorUtil.errToObj(message)
    });
  }
  max(maxLength, message) {
    return this._addCheck({
      kind: "max",
      value: maxLength,
      ...errorUtil.errToObj(message)
    });
  }
  length(len, message) {
    return this._addCheck({
      kind: "length",
      value: len,
      ...errorUtil.errToObj(message)
    });
  }
  /**
   * Equivalent to `.min(1)`
   */
  nonempty(message) {
    return this.min(1, errorUtil.errToObj(message));
  }
  trim() {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "trim" }]
    });
  }
  toLowerCase() {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "toLowerCase" }]
    });
  }
  toUpperCase() {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "toUpperCase" }]
    });
  }
  get isDatetime() {
    return !!this._def.checks.find((ch) => ch.kind === "datetime");
  }
  get isDate() {
    return !!this._def.checks.find((ch) => ch.kind === "date");
  }
  get isTime() {
    return !!this._def.checks.find((ch) => ch.kind === "time");
  }
  get isDuration() {
    return !!this._def.checks.find((ch) => ch.kind === "duration");
  }
  get isEmail() {
    return !!this._def.checks.find((ch) => ch.kind === "email");
  }
  get isURL() {
    return !!this._def.checks.find((ch) => ch.kind === "url");
  }
  get isEmoji() {
    return !!this._def.checks.find((ch) => ch.kind === "emoji");
  }
  get isUUID() {
    return !!this._def.checks.find((ch) => ch.kind === "uuid");
  }
  get isNANOID() {
    return !!this._def.checks.find((ch) => ch.kind === "nanoid");
  }
  get isCUID() {
    return !!this._def.checks.find((ch) => ch.kind === "cuid");
  }
  get isCUID2() {
    return !!this._def.checks.find((ch) => ch.kind === "cuid2");
  }
  get isULID() {
    return !!this._def.checks.find((ch) => ch.kind === "ulid");
  }
  get isIP() {
    return !!this._def.checks.find((ch) => ch.kind === "ip");
  }
  get isCIDR() {
    return !!this._def.checks.find((ch) => ch.kind === "cidr");
  }
  get isBase64() {
    return !!this._def.checks.find((ch) => ch.kind === "base64");
  }
  get isBase64url() {
    return !!this._def.checks.find((ch) => ch.kind === "base64url");
  }
  get minLength() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min;
  }
  get maxLength() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
};
ZodString.create = (params) => {
  return new ZodString({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodString,
    coerce: params?.coerce ?? false,
    ...processCreateParams(params)
  });
};
function floatSafeRemainder(val, step) {
  const valDecCount = (val.toString().split(".")[1] || "").length;
  const stepDecCount = (step.toString().split(".")[1] || "").length;
  const decCount = valDecCount > stepDecCount ? valDecCount : stepDecCount;
  const valInt = Number.parseInt(val.toFixed(decCount).replace(".", ""));
  const stepInt = Number.parseInt(step.toFixed(decCount).replace(".", ""));
  return valInt % stepInt / 10 ** decCount;
}
var ZodNumber = class _ZodNumber extends ZodType {
  constructor() {
    super(...arguments);
    this.min = this.gte;
    this.max = this.lte;
    this.step = this.multipleOf;
  }
  _parse(input) {
    if (this._def.coerce) {
      input.data = Number(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.number) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.number,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    let ctx = void 0;
    const status = new ParseStatus();
    for (const check of this._def.checks) {
      if (check.kind === "int") {
        if (!util.isInteger(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_type,
            expected: "integer",
            received: "float",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "min") {
        const tooSmall = check.inclusive ? input.data < check.value : input.data <= check.value;
        if (tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            minimum: check.value,
            type: "number",
            inclusive: check.inclusive,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        const tooBig = check.inclusive ? input.data > check.value : input.data >= check.value;
        if (tooBig) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            maximum: check.value,
            type: "number",
            inclusive: check.inclusive,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "multipleOf") {
        if (floatSafeRemainder(input.data, check.value) !== 0) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_multiple_of,
            multipleOf: check.value,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "finite") {
        if (!Number.isFinite(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_finite,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  gte(value, message) {
    return this.setLimit("min", value, true, errorUtil.toString(message));
  }
  gt(value, message) {
    return this.setLimit("min", value, false, errorUtil.toString(message));
  }
  lte(value, message) {
    return this.setLimit("max", value, true, errorUtil.toString(message));
  }
  lt(value, message) {
    return this.setLimit("max", value, false, errorUtil.toString(message));
  }
  setLimit(kind, value, inclusive, message) {
    return new _ZodNumber({
      ...this._def,
      checks: [
        ...this._def.checks,
        {
          kind,
          value,
          inclusive,
          message: errorUtil.toString(message)
        }
      ]
    });
  }
  _addCheck(check) {
    return new _ZodNumber({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  int(message) {
    return this._addCheck({
      kind: "int",
      message: errorUtil.toString(message)
    });
  }
  positive(message) {
    return this._addCheck({
      kind: "min",
      value: 0,
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  negative(message) {
    return this._addCheck({
      kind: "max",
      value: 0,
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  nonpositive(message) {
    return this._addCheck({
      kind: "max",
      value: 0,
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  nonnegative(message) {
    return this._addCheck({
      kind: "min",
      value: 0,
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  multipleOf(value, message) {
    return this._addCheck({
      kind: "multipleOf",
      value,
      message: errorUtil.toString(message)
    });
  }
  finite(message) {
    return this._addCheck({
      kind: "finite",
      message: errorUtil.toString(message)
    });
  }
  safe(message) {
    return this._addCheck({
      kind: "min",
      inclusive: true,
      value: Number.MIN_SAFE_INTEGER,
      message: errorUtil.toString(message)
    })._addCheck({
      kind: "max",
      inclusive: true,
      value: Number.MAX_SAFE_INTEGER,
      message: errorUtil.toString(message)
    });
  }
  get minValue() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min;
  }
  get maxValue() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
  get isInt() {
    return !!this._def.checks.find((ch) => ch.kind === "int" || ch.kind === "multipleOf" && util.isInteger(ch.value));
  }
  get isFinite() {
    let max = null;
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "finite" || ch.kind === "int" || ch.kind === "multipleOf") {
        return true;
      } else if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      } else if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return Number.isFinite(min) && Number.isFinite(max);
  }
};
ZodNumber.create = (params) => {
  return new ZodNumber({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodNumber,
    coerce: params?.coerce || false,
    ...processCreateParams(params)
  });
};
var ZodBigInt = class _ZodBigInt extends ZodType {
  constructor() {
    super(...arguments);
    this.min = this.gte;
    this.max = this.lte;
  }
  _parse(input) {
    if (this._def.coerce) {
      try {
        input.data = BigInt(input.data);
      } catch {
        return this._getInvalidInput(input);
      }
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.bigint) {
      return this._getInvalidInput(input);
    }
    let ctx = void 0;
    const status = new ParseStatus();
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        const tooSmall = check.inclusive ? input.data < check.value : input.data <= check.value;
        if (tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            type: "bigint",
            minimum: check.value,
            inclusive: check.inclusive,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        const tooBig = check.inclusive ? input.data > check.value : input.data >= check.value;
        if (tooBig) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            type: "bigint",
            maximum: check.value,
            inclusive: check.inclusive,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "multipleOf") {
        if (input.data % check.value !== BigInt(0)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_multiple_of,
            multipleOf: check.value,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  _getInvalidInput(input) {
    const ctx = this._getOrReturnCtx(input);
    addIssueToContext(ctx, {
      code: ZodIssueCode.invalid_type,
      expected: ZodParsedType.bigint,
      received: ctx.parsedType
    });
    return INVALID;
  }
  gte(value, message) {
    return this.setLimit("min", value, true, errorUtil.toString(message));
  }
  gt(value, message) {
    return this.setLimit("min", value, false, errorUtil.toString(message));
  }
  lte(value, message) {
    return this.setLimit("max", value, true, errorUtil.toString(message));
  }
  lt(value, message) {
    return this.setLimit("max", value, false, errorUtil.toString(message));
  }
  setLimit(kind, value, inclusive, message) {
    return new _ZodBigInt({
      ...this._def,
      checks: [
        ...this._def.checks,
        {
          kind,
          value,
          inclusive,
          message: errorUtil.toString(message)
        }
      ]
    });
  }
  _addCheck(check) {
    return new _ZodBigInt({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  positive(message) {
    return this._addCheck({
      kind: "min",
      value: BigInt(0),
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  negative(message) {
    return this._addCheck({
      kind: "max",
      value: BigInt(0),
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  nonpositive(message) {
    return this._addCheck({
      kind: "max",
      value: BigInt(0),
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  nonnegative(message) {
    return this._addCheck({
      kind: "min",
      value: BigInt(0),
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  multipleOf(value, message) {
    return this._addCheck({
      kind: "multipleOf",
      value,
      message: errorUtil.toString(message)
    });
  }
  get minValue() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min;
  }
  get maxValue() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
};
ZodBigInt.create = (params) => {
  return new ZodBigInt({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodBigInt,
    coerce: params?.coerce ?? false,
    ...processCreateParams(params)
  });
};
var ZodBoolean = class extends ZodType {
  _parse(input) {
    if (this._def.coerce) {
      input.data = Boolean(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.boolean) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.boolean,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodBoolean.create = (params) => {
  return new ZodBoolean({
    typeName: ZodFirstPartyTypeKind.ZodBoolean,
    coerce: params?.coerce || false,
    ...processCreateParams(params)
  });
};
var ZodDate = class _ZodDate extends ZodType {
  _parse(input) {
    if (this._def.coerce) {
      input.data = new Date(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.date) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.date,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    if (Number.isNaN(input.data.getTime())) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_date
      });
      return INVALID;
    }
    const status = new ParseStatus();
    let ctx = void 0;
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        if (input.data.getTime() < check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            message: check.message,
            inclusive: true,
            exact: false,
            minimum: check.value,
            type: "date"
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        if (input.data.getTime() > check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            message: check.message,
            inclusive: true,
            exact: false,
            maximum: check.value,
            type: "date"
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return {
      status: status.value,
      value: new Date(input.data.getTime())
    };
  }
  _addCheck(check) {
    return new _ZodDate({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  min(minDate, message) {
    return this._addCheck({
      kind: "min",
      value: minDate.getTime(),
      message: errorUtil.toString(message)
    });
  }
  max(maxDate, message) {
    return this._addCheck({
      kind: "max",
      value: maxDate.getTime(),
      message: errorUtil.toString(message)
    });
  }
  get minDate() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min != null ? new Date(min) : null;
  }
  get maxDate() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max != null ? new Date(max) : null;
  }
};
ZodDate.create = (params) => {
  return new ZodDate({
    checks: [],
    coerce: params?.coerce || false,
    typeName: ZodFirstPartyTypeKind.ZodDate,
    ...processCreateParams(params)
  });
};
var ZodSymbol = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.symbol) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.symbol,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodSymbol.create = (params) => {
  return new ZodSymbol({
    typeName: ZodFirstPartyTypeKind.ZodSymbol,
    ...processCreateParams(params)
  });
};
var ZodUndefined = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.undefined) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.undefined,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodUndefined.create = (params) => {
  return new ZodUndefined({
    typeName: ZodFirstPartyTypeKind.ZodUndefined,
    ...processCreateParams(params)
  });
};
var ZodNull = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.null) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.null,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodNull.create = (params) => {
  return new ZodNull({
    typeName: ZodFirstPartyTypeKind.ZodNull,
    ...processCreateParams(params)
  });
};
var ZodAny = class extends ZodType {
  constructor() {
    super(...arguments);
    this._any = true;
  }
  _parse(input) {
    return OK(input.data);
  }
};
ZodAny.create = (params) => {
  return new ZodAny({
    typeName: ZodFirstPartyTypeKind.ZodAny,
    ...processCreateParams(params)
  });
};
var ZodUnknown = class extends ZodType {
  constructor() {
    super(...arguments);
    this._unknown = true;
  }
  _parse(input) {
    return OK(input.data);
  }
};
ZodUnknown.create = (params) => {
  return new ZodUnknown({
    typeName: ZodFirstPartyTypeKind.ZodUnknown,
    ...processCreateParams(params)
  });
};
var ZodNever = class extends ZodType {
  _parse(input) {
    const ctx = this._getOrReturnCtx(input);
    addIssueToContext(ctx, {
      code: ZodIssueCode.invalid_type,
      expected: ZodParsedType.never,
      received: ctx.parsedType
    });
    return INVALID;
  }
};
ZodNever.create = (params) => {
  return new ZodNever({
    typeName: ZodFirstPartyTypeKind.ZodNever,
    ...processCreateParams(params)
  });
};
var ZodVoid = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.undefined) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.void,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodVoid.create = (params) => {
  return new ZodVoid({
    typeName: ZodFirstPartyTypeKind.ZodVoid,
    ...processCreateParams(params)
  });
};
var ZodArray = class _ZodArray extends ZodType {
  _parse(input) {
    const { ctx, status } = this._processInputParams(input);
    const def = this._def;
    if (ctx.parsedType !== ZodParsedType.array) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.array,
        received: ctx.parsedType
      });
      return INVALID;
    }
    if (def.exactLength !== null) {
      const tooBig = ctx.data.length > def.exactLength.value;
      const tooSmall = ctx.data.length < def.exactLength.value;
      if (tooBig || tooSmall) {
        addIssueToContext(ctx, {
          code: tooBig ? ZodIssueCode.too_big : ZodIssueCode.too_small,
          minimum: tooSmall ? def.exactLength.value : void 0,
          maximum: tooBig ? def.exactLength.value : void 0,
          type: "array",
          inclusive: true,
          exact: true,
          message: def.exactLength.message
        });
        status.dirty();
      }
    }
    if (def.minLength !== null) {
      if (ctx.data.length < def.minLength.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_small,
          minimum: def.minLength.value,
          type: "array",
          inclusive: true,
          exact: false,
          message: def.minLength.message
        });
        status.dirty();
      }
    }
    if (def.maxLength !== null) {
      if (ctx.data.length > def.maxLength.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_big,
          maximum: def.maxLength.value,
          type: "array",
          inclusive: true,
          exact: false,
          message: def.maxLength.message
        });
        status.dirty();
      }
    }
    if (ctx.common.async) {
      return Promise.all([...ctx.data].map((item, i) => {
        return def.type._parseAsync(new ParseInputLazyPath(ctx, item, ctx.path, i));
      })).then((result2) => {
        return ParseStatus.mergeArray(status, result2);
      });
    }
    const result = [...ctx.data].map((item, i) => {
      return def.type._parseSync(new ParseInputLazyPath(ctx, item, ctx.path, i));
    });
    return ParseStatus.mergeArray(status, result);
  }
  get element() {
    return this._def.type;
  }
  min(minLength, message) {
    return new _ZodArray({
      ...this._def,
      minLength: { value: minLength, message: errorUtil.toString(message) }
    });
  }
  max(maxLength, message) {
    return new _ZodArray({
      ...this._def,
      maxLength: { value: maxLength, message: errorUtil.toString(message) }
    });
  }
  length(len, message) {
    return new _ZodArray({
      ...this._def,
      exactLength: { value: len, message: errorUtil.toString(message) }
    });
  }
  nonempty(message) {
    return this.min(1, message);
  }
};
ZodArray.create = (schema, params) => {
  return new ZodArray({
    type: schema,
    minLength: null,
    maxLength: null,
    exactLength: null,
    typeName: ZodFirstPartyTypeKind.ZodArray,
    ...processCreateParams(params)
  });
};
function deepPartialify(schema) {
  if (schema instanceof ZodObject) {
    const newShape = {};
    for (const key in schema.shape) {
      const fieldSchema = schema.shape[key];
      newShape[key] = ZodOptional.create(deepPartialify(fieldSchema));
    }
    return new ZodObject({
      ...schema._def,
      shape: () => newShape
    });
  } else if (schema instanceof ZodArray) {
    return new ZodArray({
      ...schema._def,
      type: deepPartialify(schema.element)
    });
  } else if (schema instanceof ZodOptional) {
    return ZodOptional.create(deepPartialify(schema.unwrap()));
  } else if (schema instanceof ZodNullable) {
    return ZodNullable.create(deepPartialify(schema.unwrap()));
  } else if (schema instanceof ZodTuple) {
    return ZodTuple.create(schema.items.map((item) => deepPartialify(item)));
  } else {
    return schema;
  }
}
var ZodObject = class _ZodObject extends ZodType {
  constructor() {
    super(...arguments);
    this._cached = null;
    this.nonstrict = this.passthrough;
    this.augment = this.extend;
  }
  _getCached() {
    if (this._cached !== null)
      return this._cached;
    const shape = this._def.shape();
    const keys = util.objectKeys(shape);
    this._cached = { shape, keys };
    return this._cached;
  }
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.object) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.object,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    const { status, ctx } = this._processInputParams(input);
    const { shape, keys: shapeKeys } = this._getCached();
    const extraKeys = [];
    if (!(this._def.catchall instanceof ZodNever && this._def.unknownKeys === "strip")) {
      for (const key in ctx.data) {
        if (!shapeKeys.includes(key)) {
          extraKeys.push(key);
        }
      }
    }
    const pairs = [];
    for (const key of shapeKeys) {
      const keyValidator = shape[key];
      const value = ctx.data[key];
      pairs.push({
        key: { status: "valid", value: key },
        value: keyValidator._parse(new ParseInputLazyPath(ctx, value, ctx.path, key)),
        alwaysSet: key in ctx.data
      });
    }
    if (this._def.catchall instanceof ZodNever) {
      const unknownKeys = this._def.unknownKeys;
      if (unknownKeys === "passthrough") {
        for (const key of extraKeys) {
          pairs.push({
            key: { status: "valid", value: key },
            value: { status: "valid", value: ctx.data[key] }
          });
        }
      } else if (unknownKeys === "strict") {
        if (extraKeys.length > 0) {
          addIssueToContext(ctx, {
            code: ZodIssueCode.unrecognized_keys,
            keys: extraKeys
          });
          status.dirty();
        }
      } else if (unknownKeys === "strip") {
      } else {
        throw new Error(`Internal ZodObject error: invalid unknownKeys value.`);
      }
    } else {
      const catchall = this._def.catchall;
      for (const key of extraKeys) {
        const value = ctx.data[key];
        pairs.push({
          key: { status: "valid", value: key },
          value: catchall._parse(
            new ParseInputLazyPath(ctx, value, ctx.path, key)
            //, ctx.child(key), value, getParsedType(value)
          ),
          alwaysSet: key in ctx.data
        });
      }
    }
    if (ctx.common.async) {
      return Promise.resolve().then(async () => {
        const syncPairs = [];
        for (const pair of pairs) {
          const key = await pair.key;
          const value = await pair.value;
          syncPairs.push({
            key,
            value,
            alwaysSet: pair.alwaysSet
          });
        }
        return syncPairs;
      }).then((syncPairs) => {
        return ParseStatus.mergeObjectSync(status, syncPairs);
      });
    } else {
      return ParseStatus.mergeObjectSync(status, pairs);
    }
  }
  get shape() {
    return this._def.shape();
  }
  strict(message) {
    errorUtil.errToObj;
    return new _ZodObject({
      ...this._def,
      unknownKeys: "strict",
      ...message !== void 0 ? {
        errorMap: (issue, ctx) => {
          const defaultError = this._def.errorMap?.(issue, ctx).message ?? ctx.defaultError;
          if (issue.code === "unrecognized_keys")
            return {
              message: errorUtil.errToObj(message).message ?? defaultError
            };
          return {
            message: defaultError
          };
        }
      } : {}
    });
  }
  strip() {
    return new _ZodObject({
      ...this._def,
      unknownKeys: "strip"
    });
  }
  passthrough() {
    return new _ZodObject({
      ...this._def,
      unknownKeys: "passthrough"
    });
  }
  // const AugmentFactory =
  //   <Def extends ZodObjectDef>(def: Def) =>
  //   <Augmentation extends ZodRawShape>(
  //     augmentation: Augmentation
  //   ): ZodObject<
  //     extendShape<ReturnType<Def["shape"]>, Augmentation>,
  //     Def["unknownKeys"],
  //     Def["catchall"]
  //   > => {
  //     return new ZodObject({
  //       ...def,
  //       shape: () => ({
  //         ...def.shape(),
  //         ...augmentation,
  //       }),
  //     }) as any;
  //   };
  extend(augmentation) {
    return new _ZodObject({
      ...this._def,
      shape: () => ({
        ...this._def.shape(),
        ...augmentation
      })
    });
  }
  /**
   * Prior to zod@1.0.12 there was a bug in the
   * inferred type of merged objects. Please
   * upgrade if you are experiencing issues.
   */
  merge(merging) {
    const merged = new _ZodObject({
      unknownKeys: merging._def.unknownKeys,
      catchall: merging._def.catchall,
      shape: () => ({
        ...this._def.shape(),
        ...merging._def.shape()
      }),
      typeName: ZodFirstPartyTypeKind.ZodObject
    });
    return merged;
  }
  // merge<
  //   Incoming extends AnyZodObject,
  //   Augmentation extends Incoming["shape"],
  //   NewOutput extends {
  //     [k in keyof Augmentation | keyof Output]: k extends keyof Augmentation
  //       ? Augmentation[k]["_output"]
  //       : k extends keyof Output
  //       ? Output[k]
  //       : never;
  //   },
  //   NewInput extends {
  //     [k in keyof Augmentation | keyof Input]: k extends keyof Augmentation
  //       ? Augmentation[k]["_input"]
  //       : k extends keyof Input
  //       ? Input[k]
  //       : never;
  //   }
  // >(
  //   merging: Incoming
  // ): ZodObject<
  //   extendShape<T, ReturnType<Incoming["_def"]["shape"]>>,
  //   Incoming["_def"]["unknownKeys"],
  //   Incoming["_def"]["catchall"],
  //   NewOutput,
  //   NewInput
  // > {
  //   const merged: any = new ZodObject({
  //     unknownKeys: merging._def.unknownKeys,
  //     catchall: merging._def.catchall,
  //     shape: () =>
  //       objectUtil.mergeShapes(this._def.shape(), merging._def.shape()),
  //     typeName: ZodFirstPartyTypeKind.ZodObject,
  //   }) as any;
  //   return merged;
  // }
  setKey(key, schema) {
    return this.augment({ [key]: schema });
  }
  // merge<Incoming extends AnyZodObject>(
  //   merging: Incoming
  // ): //ZodObject<T & Incoming["_shape"], UnknownKeys, Catchall> = (merging) => {
  // ZodObject<
  //   extendShape<T, ReturnType<Incoming["_def"]["shape"]>>,
  //   Incoming["_def"]["unknownKeys"],
  //   Incoming["_def"]["catchall"]
  // > {
  //   // const mergedShape = objectUtil.mergeShapes(
  //   //   this._def.shape(),
  //   //   merging._def.shape()
  //   // );
  //   const merged: any = new ZodObject({
  //     unknownKeys: merging._def.unknownKeys,
  //     catchall: merging._def.catchall,
  //     shape: () =>
  //       objectUtil.mergeShapes(this._def.shape(), merging._def.shape()),
  //     typeName: ZodFirstPartyTypeKind.ZodObject,
  //   }) as any;
  //   return merged;
  // }
  catchall(index) {
    return new _ZodObject({
      ...this._def,
      catchall: index
    });
  }
  pick(mask) {
    const shape = {};
    for (const key of util.objectKeys(mask)) {
      if (mask[key] && this.shape[key]) {
        shape[key] = this.shape[key];
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => shape
    });
  }
  omit(mask) {
    const shape = {};
    for (const key of util.objectKeys(this.shape)) {
      if (!mask[key]) {
        shape[key] = this.shape[key];
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => shape
    });
  }
  /**
   * @deprecated
   */
  deepPartial() {
    return deepPartialify(this);
  }
  partial(mask) {
    const newShape = {};
    for (const key of util.objectKeys(this.shape)) {
      const fieldSchema = this.shape[key];
      if (mask && !mask[key]) {
        newShape[key] = fieldSchema;
      } else {
        newShape[key] = fieldSchema.optional();
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => newShape
    });
  }
  required(mask) {
    const newShape = {};
    for (const key of util.objectKeys(this.shape)) {
      if (mask && !mask[key]) {
        newShape[key] = this.shape[key];
      } else {
        const fieldSchema = this.shape[key];
        let newField = fieldSchema;
        while (newField instanceof ZodOptional) {
          newField = newField._def.innerType;
        }
        newShape[key] = newField;
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: () => newShape
    });
  }
  keyof() {
    return createZodEnum(util.objectKeys(this.shape));
  }
};
ZodObject.create = (shape, params) => {
  return new ZodObject({
    shape: () => shape,
    unknownKeys: "strip",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
ZodObject.strictCreate = (shape, params) => {
  return new ZodObject({
    shape: () => shape,
    unknownKeys: "strict",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
ZodObject.lazycreate = (shape, params) => {
  return new ZodObject({
    shape,
    unknownKeys: "strip",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
var ZodUnion = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const options = this._def.options;
    function handleResults(results) {
      for (const result of results) {
        if (result.result.status === "valid") {
          return result.result;
        }
      }
      for (const result of results) {
        if (result.result.status === "dirty") {
          ctx.common.issues.push(...result.ctx.common.issues);
          return result.result;
        }
      }
      const unionErrors = results.map((result) => new ZodError(result.ctx.common.issues));
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_union,
        unionErrors
      });
      return INVALID;
    }
    if (ctx.common.async) {
      return Promise.all(options.map(async (option) => {
        const childCtx = {
          ...ctx,
          common: {
            ...ctx.common,
            issues: []
          },
          parent: null
        };
        return {
          result: await option._parseAsync({
            data: ctx.data,
            path: ctx.path,
            parent: childCtx
          }),
          ctx: childCtx
        };
      })).then(handleResults);
    } else {
      let dirty = void 0;
      const issues = [];
      for (const option of options) {
        const childCtx = {
          ...ctx,
          common: {
            ...ctx.common,
            issues: []
          },
          parent: null
        };
        const result = option._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: childCtx
        });
        if (result.status === "valid") {
          return result;
        } else if (result.status === "dirty" && !dirty) {
          dirty = { result, ctx: childCtx };
        }
        if (childCtx.common.issues.length) {
          issues.push(childCtx.common.issues);
        }
      }
      if (dirty) {
        ctx.common.issues.push(...dirty.ctx.common.issues);
        return dirty.result;
      }
      const unionErrors = issues.map((issues2) => new ZodError(issues2));
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_union,
        unionErrors
      });
      return INVALID;
    }
  }
  get options() {
    return this._def.options;
  }
};
ZodUnion.create = (types, params) => {
  return new ZodUnion({
    options: types,
    typeName: ZodFirstPartyTypeKind.ZodUnion,
    ...processCreateParams(params)
  });
};
var getDiscriminator = (type) => {
  if (type instanceof ZodLazy) {
    return getDiscriminator(type.schema);
  } else if (type instanceof ZodEffects) {
    return getDiscriminator(type.innerType());
  } else if (type instanceof ZodLiteral) {
    return [type.value];
  } else if (type instanceof ZodEnum) {
    return type.options;
  } else if (type instanceof ZodNativeEnum) {
    return util.objectValues(type.enum);
  } else if (type instanceof ZodDefault) {
    return getDiscriminator(type._def.innerType);
  } else if (type instanceof ZodUndefined) {
    return [void 0];
  } else if (type instanceof ZodNull) {
    return [null];
  } else if (type instanceof ZodOptional) {
    return [void 0, ...getDiscriminator(type.unwrap())];
  } else if (type instanceof ZodNullable) {
    return [null, ...getDiscriminator(type.unwrap())];
  } else if (type instanceof ZodBranded) {
    return getDiscriminator(type.unwrap());
  } else if (type instanceof ZodReadonly) {
    return getDiscriminator(type.unwrap());
  } else if (type instanceof ZodCatch) {
    return getDiscriminator(type._def.innerType);
  } else {
    return [];
  }
};
var ZodDiscriminatedUnion = class _ZodDiscriminatedUnion extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.object) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.object,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const discriminator = this.discriminator;
    const discriminatorValue = ctx.data[discriminator];
    const option = this.optionsMap.get(discriminatorValue);
    if (!option) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_union_discriminator,
        options: Array.from(this.optionsMap.keys()),
        path: [discriminator]
      });
      return INVALID;
    }
    if (ctx.common.async) {
      return option._parseAsync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      });
    } else {
      return option._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      });
    }
  }
  get discriminator() {
    return this._def.discriminator;
  }
  get options() {
    return this._def.options;
  }
  get optionsMap() {
    return this._def.optionsMap;
  }
  /**
   * The constructor of the discriminated union schema. Its behaviour is very similar to that of the normal z.union() constructor.
   * However, it only allows a union of objects, all of which need to share a discriminator property. This property must
   * have a different value for each object in the union.
   * @param discriminator the name of the discriminator property
   * @param types an array of object schemas
   * @param params
   */
  static create(discriminator, options, params) {
    const optionsMap = /* @__PURE__ */ new Map();
    for (const type of options) {
      const discriminatorValues = getDiscriminator(type.shape[discriminator]);
      if (!discriminatorValues.length) {
        throw new Error(`A discriminator value for key \`${discriminator}\` could not be extracted from all schema options`);
      }
      for (const value of discriminatorValues) {
        if (optionsMap.has(value)) {
          throw new Error(`Discriminator property ${String(discriminator)} has duplicate value ${String(value)}`);
        }
        optionsMap.set(value, type);
      }
    }
    return new _ZodDiscriminatedUnion({
      typeName: ZodFirstPartyTypeKind.ZodDiscriminatedUnion,
      discriminator,
      options,
      optionsMap,
      ...processCreateParams(params)
    });
  }
};
function mergeValues(a, b) {
  const aType = getParsedType(a);
  const bType = getParsedType(b);
  if (a === b) {
    return { valid: true, data: a };
  } else if (aType === ZodParsedType.object && bType === ZodParsedType.object) {
    const bKeys = util.objectKeys(b);
    const sharedKeys = util.objectKeys(a).filter((key) => bKeys.indexOf(key) !== -1);
    const newObj = { ...a, ...b };
    for (const key of sharedKeys) {
      const sharedValue = mergeValues(a[key], b[key]);
      if (!sharedValue.valid) {
        return { valid: false };
      }
      newObj[key] = sharedValue.data;
    }
    return { valid: true, data: newObj };
  } else if (aType === ZodParsedType.array && bType === ZodParsedType.array) {
    if (a.length !== b.length) {
      return { valid: false };
    }
    const newArray = [];
    for (let index = 0; index < a.length; index++) {
      const itemA = a[index];
      const itemB = b[index];
      const sharedValue = mergeValues(itemA, itemB);
      if (!sharedValue.valid) {
        return { valid: false };
      }
      newArray.push(sharedValue.data);
    }
    return { valid: true, data: newArray };
  } else if (aType === ZodParsedType.date && bType === ZodParsedType.date && +a === +b) {
    return { valid: true, data: a };
  } else {
    return { valid: false };
  }
}
var ZodIntersection = class extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    const handleParsed = (parsedLeft, parsedRight) => {
      if (isAborted(parsedLeft) || isAborted(parsedRight)) {
        return INVALID;
      }
      const merged = mergeValues(parsedLeft.value, parsedRight.value);
      if (!merged.valid) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_intersection_types
        });
        return INVALID;
      }
      if (isDirty(parsedLeft) || isDirty(parsedRight)) {
        status.dirty();
      }
      return { status: status.value, value: merged.data };
    };
    if (ctx.common.async) {
      return Promise.all([
        this._def.left._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        }),
        this._def.right._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        })
      ]).then(([left, right]) => handleParsed(left, right));
    } else {
      return handleParsed(this._def.left._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      }), this._def.right._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      }));
    }
  }
};
ZodIntersection.create = (left, right, params) => {
  return new ZodIntersection({
    left,
    right,
    typeName: ZodFirstPartyTypeKind.ZodIntersection,
    ...processCreateParams(params)
  });
};
var ZodTuple = class _ZodTuple extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.array) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.array,
        received: ctx.parsedType
      });
      return INVALID;
    }
    if (ctx.data.length < this._def.items.length) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.too_small,
        minimum: this._def.items.length,
        inclusive: true,
        exact: false,
        type: "array"
      });
      return INVALID;
    }
    const rest = this._def.rest;
    if (!rest && ctx.data.length > this._def.items.length) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.too_big,
        maximum: this._def.items.length,
        inclusive: true,
        exact: false,
        type: "array"
      });
      status.dirty();
    }
    const items = [...ctx.data].map((item, itemIndex) => {
      const schema = this._def.items[itemIndex] || this._def.rest;
      if (!schema)
        return null;
      return schema._parse(new ParseInputLazyPath(ctx, item, ctx.path, itemIndex));
    }).filter((x) => !!x);
    if (ctx.common.async) {
      return Promise.all(items).then((results) => {
        return ParseStatus.mergeArray(status, results);
      });
    } else {
      return ParseStatus.mergeArray(status, items);
    }
  }
  get items() {
    return this._def.items;
  }
  rest(rest) {
    return new _ZodTuple({
      ...this._def,
      rest
    });
  }
};
ZodTuple.create = (schemas, params) => {
  if (!Array.isArray(schemas)) {
    throw new Error("You must pass an array of schemas to z.tuple([ ... ])");
  }
  return new ZodTuple({
    items: schemas,
    typeName: ZodFirstPartyTypeKind.ZodTuple,
    rest: null,
    ...processCreateParams(params)
  });
};
var ZodRecord = class _ZodRecord extends ZodType {
  get keySchema() {
    return this._def.keyType;
  }
  get valueSchema() {
    return this._def.valueType;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.object) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.object,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const pairs = [];
    const keyType = this._def.keyType;
    const valueType = this._def.valueType;
    for (const key in ctx.data) {
      pairs.push({
        key: keyType._parse(new ParseInputLazyPath(ctx, key, ctx.path, key)),
        value: valueType._parse(new ParseInputLazyPath(ctx, ctx.data[key], ctx.path, key)),
        alwaysSet: key in ctx.data
      });
    }
    if (ctx.common.async) {
      return ParseStatus.mergeObjectAsync(status, pairs);
    } else {
      return ParseStatus.mergeObjectSync(status, pairs);
    }
  }
  get element() {
    return this._def.valueType;
  }
  static create(first, second, third) {
    if (second instanceof ZodType) {
      return new _ZodRecord({
        keyType: first,
        valueType: second,
        typeName: ZodFirstPartyTypeKind.ZodRecord,
        ...processCreateParams(third)
      });
    }
    return new _ZodRecord({
      keyType: ZodString.create(),
      valueType: first,
      typeName: ZodFirstPartyTypeKind.ZodRecord,
      ...processCreateParams(second)
    });
  }
};
var ZodMap = class extends ZodType {
  get keySchema() {
    return this._def.keyType;
  }
  get valueSchema() {
    return this._def.valueType;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.map) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.map,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const keyType = this._def.keyType;
    const valueType = this._def.valueType;
    const pairs = [...ctx.data.entries()].map(([key, value], index) => {
      return {
        key: keyType._parse(new ParseInputLazyPath(ctx, key, ctx.path, [index, "key"])),
        value: valueType._parse(new ParseInputLazyPath(ctx, value, ctx.path, [index, "value"]))
      };
    });
    if (ctx.common.async) {
      const finalMap = /* @__PURE__ */ new Map();
      return Promise.resolve().then(async () => {
        for (const pair of pairs) {
          const key = await pair.key;
          const value = await pair.value;
          if (key.status === "aborted" || value.status === "aborted") {
            return INVALID;
          }
          if (key.status === "dirty" || value.status === "dirty") {
            status.dirty();
          }
          finalMap.set(key.value, value.value);
        }
        return { status: status.value, value: finalMap };
      });
    } else {
      const finalMap = /* @__PURE__ */ new Map();
      for (const pair of pairs) {
        const key = pair.key;
        const value = pair.value;
        if (key.status === "aborted" || value.status === "aborted") {
          return INVALID;
        }
        if (key.status === "dirty" || value.status === "dirty") {
          status.dirty();
        }
        finalMap.set(key.value, value.value);
      }
      return { status: status.value, value: finalMap };
    }
  }
};
ZodMap.create = (keyType, valueType, params) => {
  return new ZodMap({
    valueType,
    keyType,
    typeName: ZodFirstPartyTypeKind.ZodMap,
    ...processCreateParams(params)
  });
};
var ZodSet = class _ZodSet extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.set) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.set,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const def = this._def;
    if (def.minSize !== null) {
      if (ctx.data.size < def.minSize.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_small,
          minimum: def.minSize.value,
          type: "set",
          inclusive: true,
          exact: false,
          message: def.minSize.message
        });
        status.dirty();
      }
    }
    if (def.maxSize !== null) {
      if (ctx.data.size > def.maxSize.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_big,
          maximum: def.maxSize.value,
          type: "set",
          inclusive: true,
          exact: false,
          message: def.maxSize.message
        });
        status.dirty();
      }
    }
    const valueType = this._def.valueType;
    function finalizeSet(elements2) {
      const parsedSet = /* @__PURE__ */ new Set();
      for (const element of elements2) {
        if (element.status === "aborted")
          return INVALID;
        if (element.status === "dirty")
          status.dirty();
        parsedSet.add(element.value);
      }
      return { status: status.value, value: parsedSet };
    }
    const elements = [...ctx.data.values()].map((item, i) => valueType._parse(new ParseInputLazyPath(ctx, item, ctx.path, i)));
    if (ctx.common.async) {
      return Promise.all(elements).then((elements2) => finalizeSet(elements2));
    } else {
      return finalizeSet(elements);
    }
  }
  min(minSize, message) {
    return new _ZodSet({
      ...this._def,
      minSize: { value: minSize, message: errorUtil.toString(message) }
    });
  }
  max(maxSize, message) {
    return new _ZodSet({
      ...this._def,
      maxSize: { value: maxSize, message: errorUtil.toString(message) }
    });
  }
  size(size, message) {
    return this.min(size, message).max(size, message);
  }
  nonempty(message) {
    return this.min(1, message);
  }
};
ZodSet.create = (valueType, params) => {
  return new ZodSet({
    valueType,
    minSize: null,
    maxSize: null,
    typeName: ZodFirstPartyTypeKind.ZodSet,
    ...processCreateParams(params)
  });
};
var ZodFunction = class _ZodFunction extends ZodType {
  constructor() {
    super(...arguments);
    this.validate = this.implement;
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.function) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.function,
        received: ctx.parsedType
      });
      return INVALID;
    }
    function makeArgsIssue(args, error) {
      return makeIssue({
        data: args,
        path: ctx.path,
        errorMaps: [ctx.common.contextualErrorMap, ctx.schemaErrorMap, getErrorMap(), en_default].filter((x) => !!x),
        issueData: {
          code: ZodIssueCode.invalid_arguments,
          argumentsError: error
        }
      });
    }
    function makeReturnsIssue(returns, error) {
      return makeIssue({
        data: returns,
        path: ctx.path,
        errorMaps: [ctx.common.contextualErrorMap, ctx.schemaErrorMap, getErrorMap(), en_default].filter((x) => !!x),
        issueData: {
          code: ZodIssueCode.invalid_return_type,
          returnTypeError: error
        }
      });
    }
    const params = { errorMap: ctx.common.contextualErrorMap };
    const fn = ctx.data;
    if (this._def.returns instanceof ZodPromise) {
      const me = this;
      return OK(async function(...args) {
        const error = new ZodError([]);
        const parsedArgs = await me._def.args.parseAsync(args, params).catch((e) => {
          error.addIssue(makeArgsIssue(args, e));
          throw error;
        });
        const result = await Reflect.apply(fn, this, parsedArgs);
        const parsedReturns = await me._def.returns._def.type.parseAsync(result, params).catch((e) => {
          error.addIssue(makeReturnsIssue(result, e));
          throw error;
        });
        return parsedReturns;
      });
    } else {
      const me = this;
      return OK(function(...args) {
        const parsedArgs = me._def.args.safeParse(args, params);
        if (!parsedArgs.success) {
          throw new ZodError([makeArgsIssue(args, parsedArgs.error)]);
        }
        const result = Reflect.apply(fn, this, parsedArgs.data);
        const parsedReturns = me._def.returns.safeParse(result, params);
        if (!parsedReturns.success) {
          throw new ZodError([makeReturnsIssue(result, parsedReturns.error)]);
        }
        return parsedReturns.data;
      });
    }
  }
  parameters() {
    return this._def.args;
  }
  returnType() {
    return this._def.returns;
  }
  args(...items) {
    return new _ZodFunction({
      ...this._def,
      args: ZodTuple.create(items).rest(ZodUnknown.create())
    });
  }
  returns(returnType) {
    return new _ZodFunction({
      ...this._def,
      returns: returnType
    });
  }
  implement(func) {
    const validatedFunc = this.parse(func);
    return validatedFunc;
  }
  strictImplement(func) {
    const validatedFunc = this.parse(func);
    return validatedFunc;
  }
  static create(args, returns, params) {
    return new _ZodFunction({
      args: args ? args : ZodTuple.create([]).rest(ZodUnknown.create()),
      returns: returns || ZodUnknown.create(),
      typeName: ZodFirstPartyTypeKind.ZodFunction,
      ...processCreateParams(params)
    });
  }
};
var ZodLazy = class extends ZodType {
  get schema() {
    return this._def.getter();
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const lazySchema = this._def.getter();
    return lazySchema._parse({ data: ctx.data, path: ctx.path, parent: ctx });
  }
};
ZodLazy.create = (getter, params) => {
  return new ZodLazy({
    getter,
    typeName: ZodFirstPartyTypeKind.ZodLazy,
    ...processCreateParams(params)
  });
};
var ZodLiteral = class extends ZodType {
  _parse(input) {
    if (input.data !== this._def.value) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_literal,
        expected: this._def.value
      });
      return INVALID;
    }
    return { status: "valid", value: input.data };
  }
  get value() {
    return this._def.value;
  }
};
ZodLiteral.create = (value, params) => {
  return new ZodLiteral({
    value,
    typeName: ZodFirstPartyTypeKind.ZodLiteral,
    ...processCreateParams(params)
  });
};
function createZodEnum(values, params) {
  return new ZodEnum({
    values,
    typeName: ZodFirstPartyTypeKind.ZodEnum,
    ...processCreateParams(params)
  });
}
var ZodEnum = class _ZodEnum extends ZodType {
  _parse(input) {
    if (typeof input.data !== "string") {
      const ctx = this._getOrReturnCtx(input);
      const expectedValues = this._def.values;
      addIssueToContext(ctx, {
        expected: util.joinValues(expectedValues),
        received: ctx.parsedType,
        code: ZodIssueCode.invalid_type
      });
      return INVALID;
    }
    if (!this._cache) {
      this._cache = new Set(this._def.values);
    }
    if (!this._cache.has(input.data)) {
      const ctx = this._getOrReturnCtx(input);
      const expectedValues = this._def.values;
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_enum_value,
        options: expectedValues
      });
      return INVALID;
    }
    return OK(input.data);
  }
  get options() {
    return this._def.values;
  }
  get enum() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  get Values() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  get Enum() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  extract(values, newDef = this._def) {
    return _ZodEnum.create(values, {
      ...this._def,
      ...newDef
    });
  }
  exclude(values, newDef = this._def) {
    return _ZodEnum.create(this.options.filter((opt) => !values.includes(opt)), {
      ...this._def,
      ...newDef
    });
  }
};
ZodEnum.create = createZodEnum;
var ZodNativeEnum = class extends ZodType {
  _parse(input) {
    const nativeEnumValues = util.getValidEnumValues(this._def.values);
    const ctx = this._getOrReturnCtx(input);
    if (ctx.parsedType !== ZodParsedType.string && ctx.parsedType !== ZodParsedType.number) {
      const expectedValues = util.objectValues(nativeEnumValues);
      addIssueToContext(ctx, {
        expected: util.joinValues(expectedValues),
        received: ctx.parsedType,
        code: ZodIssueCode.invalid_type
      });
      return INVALID;
    }
    if (!this._cache) {
      this._cache = new Set(util.getValidEnumValues(this._def.values));
    }
    if (!this._cache.has(input.data)) {
      const expectedValues = util.objectValues(nativeEnumValues);
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_enum_value,
        options: expectedValues
      });
      return INVALID;
    }
    return OK(input.data);
  }
  get enum() {
    return this._def.values;
  }
};
ZodNativeEnum.create = (values, params) => {
  return new ZodNativeEnum({
    values,
    typeName: ZodFirstPartyTypeKind.ZodNativeEnum,
    ...processCreateParams(params)
  });
};
var ZodPromise = class extends ZodType {
  unwrap() {
    return this._def.type;
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.promise && ctx.common.async === false) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.promise,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const promisified = ctx.parsedType === ZodParsedType.promise ? ctx.data : Promise.resolve(ctx.data);
    return OK(promisified.then((data) => {
      return this._def.type.parseAsync(data, {
        path: ctx.path,
        errorMap: ctx.common.contextualErrorMap
      });
    }));
  }
};
ZodPromise.create = (schema, params) => {
  return new ZodPromise({
    type: schema,
    typeName: ZodFirstPartyTypeKind.ZodPromise,
    ...processCreateParams(params)
  });
};
var ZodEffects = class extends ZodType {
  innerType() {
    return this._def.schema;
  }
  sourceType() {
    return this._def.schema._def.typeName === ZodFirstPartyTypeKind.ZodEffects ? this._def.schema.sourceType() : this._def.schema;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    const effect = this._def.effect || null;
    const checkCtx = {
      addIssue: (arg) => {
        addIssueToContext(ctx, arg);
        if (arg.fatal) {
          status.abort();
        } else {
          status.dirty();
        }
      },
      get path() {
        return ctx.path;
      }
    };
    checkCtx.addIssue = checkCtx.addIssue.bind(checkCtx);
    if (effect.type === "preprocess") {
      const processed = effect.transform(ctx.data, checkCtx);
      if (ctx.common.async) {
        return Promise.resolve(processed).then(async (processed2) => {
          if (status.value === "aborted")
            return INVALID;
          const result = await this._def.schema._parseAsync({
            data: processed2,
            path: ctx.path,
            parent: ctx
          });
          if (result.status === "aborted")
            return INVALID;
          if (result.status === "dirty")
            return DIRTY(result.value);
          if (status.value === "dirty")
            return DIRTY(result.value);
          return result;
        });
      } else {
        if (status.value === "aborted")
          return INVALID;
        const result = this._def.schema._parseSync({
          data: processed,
          path: ctx.path,
          parent: ctx
        });
        if (result.status === "aborted")
          return INVALID;
        if (result.status === "dirty")
          return DIRTY(result.value);
        if (status.value === "dirty")
          return DIRTY(result.value);
        return result;
      }
    }
    if (effect.type === "refinement") {
      const executeRefinement = (acc) => {
        const result = effect.refinement(acc, checkCtx);
        if (ctx.common.async) {
          return Promise.resolve(result);
        }
        if (result instanceof Promise) {
          throw new Error("Async refinement encountered during synchronous parse operation. Use .parseAsync instead.");
        }
        return acc;
      };
      if (ctx.common.async === false) {
        const inner = this._def.schema._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (inner.status === "aborted")
          return INVALID;
        if (inner.status === "dirty")
          status.dirty();
        executeRefinement(inner.value);
        return { status: status.value, value: inner.value };
      } else {
        return this._def.schema._parseAsync({ data: ctx.data, path: ctx.path, parent: ctx }).then((inner) => {
          if (inner.status === "aborted")
            return INVALID;
          if (inner.status === "dirty")
            status.dirty();
          return executeRefinement(inner.value).then(() => {
            return { status: status.value, value: inner.value };
          });
        });
      }
    }
    if (effect.type === "transform") {
      if (ctx.common.async === false) {
        const base = this._def.schema._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (!isValid(base))
          return INVALID;
        const result = effect.transform(base.value, checkCtx);
        if (result instanceof Promise) {
          throw new Error(`Asynchronous transform encountered during synchronous parse operation. Use .parseAsync instead.`);
        }
        return { status: status.value, value: result };
      } else {
        return this._def.schema._parseAsync({ data: ctx.data, path: ctx.path, parent: ctx }).then((base) => {
          if (!isValid(base))
            return INVALID;
          return Promise.resolve(effect.transform(base.value, checkCtx)).then((result) => ({
            status: status.value,
            value: result
          }));
        });
      }
    }
    util.assertNever(effect);
  }
};
ZodEffects.create = (schema, effect, params) => {
  return new ZodEffects({
    schema,
    typeName: ZodFirstPartyTypeKind.ZodEffects,
    effect,
    ...processCreateParams(params)
  });
};
ZodEffects.createWithPreprocess = (preprocess, schema, params) => {
  return new ZodEffects({
    schema,
    effect: { type: "preprocess", transform: preprocess },
    typeName: ZodFirstPartyTypeKind.ZodEffects,
    ...processCreateParams(params)
  });
};
var ZodOptional = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType === ZodParsedType.undefined) {
      return OK(void 0);
    }
    return this._def.innerType._parse(input);
  }
  unwrap() {
    return this._def.innerType;
  }
};
ZodOptional.create = (type, params) => {
  return new ZodOptional({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodOptional,
    ...processCreateParams(params)
  });
};
var ZodNullable = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType === ZodParsedType.null) {
      return OK(null);
    }
    return this._def.innerType._parse(input);
  }
  unwrap() {
    return this._def.innerType;
  }
};
ZodNullable.create = (type, params) => {
  return new ZodNullable({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodNullable,
    ...processCreateParams(params)
  });
};
var ZodDefault = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    let data = ctx.data;
    if (ctx.parsedType === ZodParsedType.undefined) {
      data = this._def.defaultValue();
    }
    return this._def.innerType._parse({
      data,
      path: ctx.path,
      parent: ctx
    });
  }
  removeDefault() {
    return this._def.innerType;
  }
};
ZodDefault.create = (type, params) => {
  return new ZodDefault({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodDefault,
    defaultValue: typeof params.default === "function" ? params.default : () => params.default,
    ...processCreateParams(params)
  });
};
var ZodCatch = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const newCtx = {
      ...ctx,
      common: {
        ...ctx.common,
        issues: []
      }
    };
    const result = this._def.innerType._parse({
      data: newCtx.data,
      path: newCtx.path,
      parent: {
        ...newCtx
      }
    });
    if (isAsync(result)) {
      return result.then((result2) => {
        return {
          status: "valid",
          value: result2.status === "valid" ? result2.value : this._def.catchValue({
            get error() {
              return new ZodError(newCtx.common.issues);
            },
            input: newCtx.data
          })
        };
      });
    } else {
      return {
        status: "valid",
        value: result.status === "valid" ? result.value : this._def.catchValue({
          get error() {
            return new ZodError(newCtx.common.issues);
          },
          input: newCtx.data
        })
      };
    }
  }
  removeCatch() {
    return this._def.innerType;
  }
};
ZodCatch.create = (type, params) => {
  return new ZodCatch({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodCatch,
    catchValue: typeof params.catch === "function" ? params.catch : () => params.catch,
    ...processCreateParams(params)
  });
};
var ZodNaN = class extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.nan) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.nan,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return { status: "valid", value: input.data };
  }
};
ZodNaN.create = (params) => {
  return new ZodNaN({
    typeName: ZodFirstPartyTypeKind.ZodNaN,
    ...processCreateParams(params)
  });
};
var BRAND = /* @__PURE__ */ Symbol("zod_brand");
var ZodBranded = class extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const data = ctx.data;
    return this._def.type._parse({
      data,
      path: ctx.path,
      parent: ctx
    });
  }
  unwrap() {
    return this._def.type;
  }
};
var ZodPipeline = class _ZodPipeline extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.common.async) {
      const handleAsync = async () => {
        const inResult = await this._def.in._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (inResult.status === "aborted")
          return INVALID;
        if (inResult.status === "dirty") {
          status.dirty();
          return DIRTY(inResult.value);
        } else {
          return this._def.out._parseAsync({
            data: inResult.value,
            path: ctx.path,
            parent: ctx
          });
        }
      };
      return handleAsync();
    } else {
      const inResult = this._def.in._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      });
      if (inResult.status === "aborted")
        return INVALID;
      if (inResult.status === "dirty") {
        status.dirty();
        return {
          status: "dirty",
          value: inResult.value
        };
      } else {
        return this._def.out._parseSync({
          data: inResult.value,
          path: ctx.path,
          parent: ctx
        });
      }
    }
  }
  static create(a, b) {
    return new _ZodPipeline({
      in: a,
      out: b,
      typeName: ZodFirstPartyTypeKind.ZodPipeline
    });
  }
};
var ZodReadonly = class extends ZodType {
  _parse(input) {
    const result = this._def.innerType._parse(input);
    const freeze = (data) => {
      if (isValid(data)) {
        data.value = Object.freeze(data.value);
      }
      return data;
    };
    return isAsync(result) ? result.then((data) => freeze(data)) : freeze(result);
  }
  unwrap() {
    return this._def.innerType;
  }
};
ZodReadonly.create = (type, params) => {
  return new ZodReadonly({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodReadonly,
    ...processCreateParams(params)
  });
};
function cleanParams(params, data) {
  const p = typeof params === "function" ? params(data) : typeof params === "string" ? { message: params } : params;
  const p2 = typeof p === "string" ? { message: p } : p;
  return p2;
}
function custom(check, _params = {}, fatal) {
  if (check)
    return ZodAny.create().superRefine((data, ctx) => {
      const r = check(data);
      if (r instanceof Promise) {
        return r.then((r2) => {
          if (!r2) {
            const params = cleanParams(_params, data);
            const _fatal = params.fatal ?? fatal ?? true;
            ctx.addIssue({ code: "custom", ...params, fatal: _fatal });
          }
        });
      }
      if (!r) {
        const params = cleanParams(_params, data);
        const _fatal = params.fatal ?? fatal ?? true;
        ctx.addIssue({ code: "custom", ...params, fatal: _fatal });
      }
      return;
    });
  return ZodAny.create();
}
var late = {
  object: ZodObject.lazycreate
};
var ZodFirstPartyTypeKind;
(function(ZodFirstPartyTypeKind2) {
  ZodFirstPartyTypeKind2["ZodString"] = "ZodString";
  ZodFirstPartyTypeKind2["ZodNumber"] = "ZodNumber";
  ZodFirstPartyTypeKind2["ZodNaN"] = "ZodNaN";
  ZodFirstPartyTypeKind2["ZodBigInt"] = "ZodBigInt";
  ZodFirstPartyTypeKind2["ZodBoolean"] = "ZodBoolean";
  ZodFirstPartyTypeKind2["ZodDate"] = "ZodDate";
  ZodFirstPartyTypeKind2["ZodSymbol"] = "ZodSymbol";
  ZodFirstPartyTypeKind2["ZodUndefined"] = "ZodUndefined";
  ZodFirstPartyTypeKind2["ZodNull"] = "ZodNull";
  ZodFirstPartyTypeKind2["ZodAny"] = "ZodAny";
  ZodFirstPartyTypeKind2["ZodUnknown"] = "ZodUnknown";
  ZodFirstPartyTypeKind2["ZodNever"] = "ZodNever";
  ZodFirstPartyTypeKind2["ZodVoid"] = "ZodVoid";
  ZodFirstPartyTypeKind2["ZodArray"] = "ZodArray";
  ZodFirstPartyTypeKind2["ZodObject"] = "ZodObject";
  ZodFirstPartyTypeKind2["ZodUnion"] = "ZodUnion";
  ZodFirstPartyTypeKind2["ZodDiscriminatedUnion"] = "ZodDiscriminatedUnion";
  ZodFirstPartyTypeKind2["ZodIntersection"] = "ZodIntersection";
  ZodFirstPartyTypeKind2["ZodTuple"] = "ZodTuple";
  ZodFirstPartyTypeKind2["ZodRecord"] = "ZodRecord";
  ZodFirstPartyTypeKind2["ZodMap"] = "ZodMap";
  ZodFirstPartyTypeKind2["ZodSet"] = "ZodSet";
  ZodFirstPartyTypeKind2["ZodFunction"] = "ZodFunction";
  ZodFirstPartyTypeKind2["ZodLazy"] = "ZodLazy";
  ZodFirstPartyTypeKind2["ZodLiteral"] = "ZodLiteral";
  ZodFirstPartyTypeKind2["ZodEnum"] = "ZodEnum";
  ZodFirstPartyTypeKind2["ZodEffects"] = "ZodEffects";
  ZodFirstPartyTypeKind2["ZodNativeEnum"] = "ZodNativeEnum";
  ZodFirstPartyTypeKind2["ZodOptional"] = "ZodOptional";
  ZodFirstPartyTypeKind2["ZodNullable"] = "ZodNullable";
  ZodFirstPartyTypeKind2["ZodDefault"] = "ZodDefault";
  ZodFirstPartyTypeKind2["ZodCatch"] = "ZodCatch";
  ZodFirstPartyTypeKind2["ZodPromise"] = "ZodPromise";
  ZodFirstPartyTypeKind2["ZodBranded"] = "ZodBranded";
  ZodFirstPartyTypeKind2["ZodPipeline"] = "ZodPipeline";
  ZodFirstPartyTypeKind2["ZodReadonly"] = "ZodReadonly";
})(ZodFirstPartyTypeKind || (ZodFirstPartyTypeKind = {}));
var instanceOfType = (cls, params = {
  message: `Input not instance of ${cls.name}`
}) => custom((data) => data instanceof cls, params);
var stringType = ZodString.create;
var numberType = ZodNumber.create;
var nanType = ZodNaN.create;
var bigIntType = ZodBigInt.create;
var booleanType = ZodBoolean.create;
var dateType = ZodDate.create;
var symbolType = ZodSymbol.create;
var undefinedType = ZodUndefined.create;
var nullType = ZodNull.create;
var anyType = ZodAny.create;
var unknownType = ZodUnknown.create;
var neverType = ZodNever.create;
var voidType = ZodVoid.create;
var arrayType = ZodArray.create;
var objectType = ZodObject.create;
var strictObjectType = ZodObject.strictCreate;
var unionType = ZodUnion.create;
var discriminatedUnionType = ZodDiscriminatedUnion.create;
var intersectionType = ZodIntersection.create;
var tupleType = ZodTuple.create;
var recordType = ZodRecord.create;
var mapType = ZodMap.create;
var setType = ZodSet.create;
var functionType = ZodFunction.create;
var lazyType = ZodLazy.create;
var literalType = ZodLiteral.create;
var enumType = ZodEnum.create;
var nativeEnumType = ZodNativeEnum.create;
var promiseType = ZodPromise.create;
var effectsType = ZodEffects.create;
var optionalType = ZodOptional.create;
var nullableType = ZodNullable.create;
var preprocessType = ZodEffects.createWithPreprocess;
var pipelineType = ZodPipeline.create;
var ostring = () => stringType().optional();
var onumber = () => numberType().optional();
var oboolean = () => booleanType().optional();
var coerce = {
  string: ((arg) => ZodString.create({ ...arg, coerce: true })),
  number: ((arg) => ZodNumber.create({ ...arg, coerce: true })),
  boolean: ((arg) => ZodBoolean.create({
    ...arg,
    coerce: true
  })),
  bigint: ((arg) => ZodBigInt.create({ ...arg, coerce: true })),
  date: ((arg) => ZodDate.create({ ...arg, coerce: true }))
};
var NEVER = INVALID;

// src/modules/branding/tokens.ts
var HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;
var hexColorSchema = external_exports.string().regex(HEX_COLOR_REGEX, "Theme colour token must be a valid 6-digit hex colour (#RRGGBB)");
var themeTokensSchema = external_exports.object({
  primary: hexColorSchema,
  secondary: hexColorSchema,
  accent: hexColorSchema,
  primaryButton: hexColorSchema,
  buttonText: hexColorSchema,
  pageBg: hexColorSchema,
  surfaceBg: hexColorSchema,
  bodyText: hexColorSchema,
  mutedText: hexColorSchema,
  border: hexColorSchema,
  headerBg: hexColorSchema,
  footerBg: hexColorSchema
}).strict();
var DEFAULT_THEME_TOKENS = {
  primary: "#7A1741",
  secondary: "#9B2B57",
  accent: "#B87324",
  primaryButton: "#7A1741",
  buttonText: "#FFFFFF",
  pageBg: "#FCF8F5",
  surfaceBg: "#F4ECE6",
  bodyText: "#24141B",
  mutedText: "#6B4D59",
  border: "#E5D6CE",
  headerBg: "#5E1031",
  footerBg: "#460B24"
};

// src/modules/catalogue/nameplate-core.ts
var DEFAULT_NAMEPLATE_CONFIG = {
  categories: [
    { category: "Doctor", colourName: "Black", colourHex: "#111827", textHex: "#FFFFFF" },
    { category: "Matron", colourName: "Black", colourHex: "#111827", textHex: "#FFFFFF" },
    { category: "Assistant Matron", colourName: "Purple", colourHex: "#6D28D9", textHex: "#FFFFFF" },
    { category: "Tutor", colourName: "Russia Pink", colourHex: "#C2597E", textHex: "#FFFFFF" },
    { category: "PSY Nursing", colourName: "Yellow", colourHex: "#FACC15", textHex: "#111827" },
    { category: "PAED Nursing", colourName: "Baby Pink", colourHex: "#F9A8D4", textHex: "#111827" },
    { category: "PHN", colourName: "Cherry Red", colourHex: "#9F1239", textHex: "#FFFFFF" },
    { category: "IC", colourName: "Red", colourHex: "#DC2626", textHex: "#FFFFFF" },
    { category: "SN", colourName: "Blue", colourHex: "#1D4ED8", textHex: "#FFFFFF" },
    { category: "LHV/ANM", colourName: "Green", colourHex: "#15803D", textHex: "#FFFFFF" },
    { category: "Student", colourName: "White", colourHex: "#FFFFFF", textHex: "#111827" },
    { category: "\u0935\u0948\u091C\u094D\u091E\u093E\u0928\u093F\u0915 \u0905\u0927\u093F\u0915\u093E\u0930\u0940 (Scientific Officer)", colourName: "Blue", colourHex: "#1D4ED8", textHex: "#FFFFFF" },
    { category: "\u0914\u0937\u0927 \u0928\u093F\u0930\u094D\u092E\u093E\u0923 \u0905\u0927\u093F\u0915\u093E\u0930\u0940 (Pharmacist)", colourName: "White", colourHex: "#FFFFFF", textHex: "#111827" },
    { category: "\u092A\u094D\u0930\u092F\u094B\u0917\u0936\u093E\u0933\u093E \u0924\u0902\u0924\u094D\u0930\u091C\u094D\u091E (Laboratory Technician)", colourName: "Yellow", colourHex: "#FACC15", textHex: "#111827" }
  ],
  materials: {
    "Brass Coated": 350,
    Acrylic: 150,
    "Acrylic Coated": 250
  },
  fittings: {
    "Safety Pin": 0,
    Magnetic: 50
  },
  glassShieldSurcharge: 50,
  maxNameLength: 35,
  maxDesignationLength: 30,
  codAllowed: false,
  stockTracking: false
};
var hexSchema = external_exports.string().regex(/^#[0-9A-Fa-f]{6}$/);
var namePlateConfigOverrideSchema = external_exports.object({
  categories: external_exports.array(
    external_exports.object({
      category: external_exports.string().trim().min(1).max(80),
      colourName: external_exports.string().trim().min(1).max(60),
      colourHex: hexSchema,
      textHex: hexSchema.optional()
    })
  ).min(1).optional(),
  materials: external_exports.record(external_exports.string().trim().min(1), external_exports.number().finite().min(0)).optional(),
  fittings: external_exports.record(external_exports.string().trim().min(1), external_exports.number().finite().min(0)).optional(),
  glassShieldSurcharge: external_exports.number().finite().min(0).optional(),
  maxNameLength: external_exports.number().int().min(5).max(80).optional(),
  maxDesignationLength: external_exports.number().int().min(5).max(80).optional()
});

// prisma/seed.ts
var ROLES = [
  { code: "OWNER", name: "Owner", description: "Full system access including billing, RBAC, and branding", isSystem: true },
  { code: "STORE_MANAGER", name: "Store Manager", description: "Manage orders, catalogue, inventory, and enquiries", isSystem: true },
  { code: "ORDER_OPERATOR", name: "Order Operator", description: "Process orders, invoices, and NimbusPost shipments", isSystem: true },
  { code: "CATALOGUE_MANAGER", name: "Catalogue Manager", description: "Manage products, variants, attributes, and pricing", isSystem: true },
  { code: "BRANDING_MANAGER", name: "Branding Manager", description: "Manage storefront theme, branding, banners, and CMS pages", isSystem: true },
  { code: "READ_ONLY_ANALYST", name: "Read-Only Analyst", description: "View reports, orders, and analytics without mutations", isSystem: true }
];
var PERMISSIONS = [
  { code: "catalogue:read", module: "catalogue", description: "View products, categories, and attributes" },
  { code: "catalogue:write", module: "catalogue", description: "Create and edit products, variants, and attributes" },
  { code: "inventory:read", module: "inventory", description: "View stock levels and movements" },
  { code: "inventory:write", module: "inventory", description: "Adjust stock and manage reservations" },
  { code: "orders:read", module: "orders", description: "View customer orders and invoices" },
  { code: "orders:write", module: "orders", description: "Update order statuses and process cancellations" },
  { code: "shipping:write", module: "shipping", description: "Book and cancel shipments via NimbusPost" },
  { code: "payments:read", module: "payments", description: "View payment transactions and webhook logs" },
  { code: "payments:refund", module: "payments", description: "Initiate refunds and reconcile COD" },
  { code: "enquiries:read", module: "enquiries", description: "View bulk enquiries" },
  { code: "enquiries:write", module: "enquiries", description: "Update bulk enquiry status and add notes" },
  { code: "cms:write", module: "cms", description: "Manage banners, FAQs, pages, and testimonials" },
  { code: "branding:read", module: "branding", description: "View store branding and theme settings" },
  { code: "branding:write", module: "branding", description: "Edit draft branding and publish storefront theme" },
  { code: "settings:read", module: "settings", description: "View store settings and masked credentials" },
  { code: "settings:write", module: "settings", description: "Modify store settings and integration credentials" },
  { code: "rbac:manage", module: "rbac", description: "Manage admin users, roles, and permissions" },
  { code: "reports:read", module: "reports", description: "View GST, sales, and inventory reports" }
];
var ROLE_PERMISSION_MAP = {
  OWNER: PERMISSIONS.map((p) => p.code),
  STORE_MANAGER: [
    "catalogue:read",
    "catalogue:write",
    "inventory:read",
    "inventory:write",
    "orders:read",
    "orders:write",
    "shipping:write",
    "payments:read",
    "enquiries:read",
    "enquiries:write",
    "cms:write",
    "branding:read",
    "reports:read"
  ],
  ORDER_OPERATOR: ["orders:read", "orders:write", "shipping:write", "inventory:read"],
  CATALOGUE_MANAGER: ["catalogue:read", "catalogue:write", "inventory:read", "inventory:write"],
  BRANDING_MANAGER: ["branding:read", "branding:write", "cms:write"],
  READ_ONLY_ANALYST: ["catalogue:read", "inventory:read", "orders:read", "payments:read", "enquiries:read", "branding:read", "reports:read"]
};
var CATEGORIES = [
  { name: "Doctor Aprons", slug: "doctor-aprons", description: "Pure cotton, cotton-mix, designer, dental, student and industrial medical aprons", sortOrder: 1 },
  { name: "Nursing Uniforms", slug: "nursing-uniforms", description: "Stitched female and gents nursing uniforms in camel and clinical white", sortOrder: 2 },
  { name: "Scrubs & OT Dress", slug: "scrubs-ot-dress", description: "Breathable surgical scrub suits, OT dresses and surgical caps", sortOrder: 3 },
  { name: "Sweaters", slug: "sweaters", description: "Hospital uniform woollen-blend sweaters for clinical staff", sortOrder: 4 },
  { name: "Name Plates", slug: "name-plates", description: "Custom engraved medical name plates with pin, magnetic, or glass shield", sortOrder: 5 },
  { name: "Accessories", slug: "accessories", description: "ID card holders, ID card laces, socks and clinical utility accessories", sortOrder: 6 },
  { name: "Uniform Fabric", slug: "uniform-fabric", description: "Female and gents unstitched uniform dress material cloth", sortOrder: 7 }
];
var PROFESSIONS = [
  { name: "Doctors", slug: "doctors", description: "Physicians, surgeons, and resident doctors", sortOrder: 1 },
  { name: "Nursing Staff", slug: "nursing-staff", description: "Registered nurses, matrons, and ward staff", sortOrder: 2 },
  { name: "Paramedical/OT", slug: "paramedical-ot", description: "Operation theatre technicians and paramedics", sortOrder: 3 },
  { name: "Dental", slug: "dental", description: "Dentists and dental clinic staff", sortOrder: 4 },
  { name: "Students", slug: "students", description: "MBBS, nursing, and paramedical students", sortOrder: 5 },
  { name: "Industrial", slug: "industrial", description: "Laboratory and industrial safety personnel", sortOrder: 6 }
];
var ATTRIBUTES = [
  {
    name: "Size",
    slug: "size",
    type: AttributeType.SELECT,
    sortOrder: 1,
    values: [
      { value: "30", slug: "30", sortOrder: 1 },
      { value: "32", slug: "32", sortOrder: 2 },
      { value: "34", slug: "34", sortOrder: 3 },
      { value: "36", slug: "36", sortOrder: 4 },
      { value: "38", slug: "38", sortOrder: 5 },
      { value: "40", slug: "40", sortOrder: 6 },
      { value: "42", slug: "42", sortOrder: 7 },
      { value: "44", slug: "44", sortOrder: 8 },
      { value: "46", slug: "46", sortOrder: 9 },
      { value: "48", slug: "48", sortOrder: 10 },
      { value: "S", slug: "s", sortOrder: 11 },
      { value: "M", slug: "m", sortOrder: 12 },
      { value: "L", slug: "l", sortOrder: 13 },
      { value: "XL", slug: "xl", sortOrder: 14 },
      { value: "XXL", slug: "xxl", sortOrder: 15 },
      { value: "S/M", slug: "s-m", sortOrder: 16 },
      { value: "L/XL", slug: "l-xl", sortOrder: 17 },
      { value: "2XL", slug: "2xl", sortOrder: 18 },
      { value: "2XL/3XL", slug: "2xl-3xl", sortOrder: 19 },
      { value: "3XL-5XL", slug: "3xl-5xl", sortOrder: 20 },
      { value: "4XL/5XL", slug: "4xl-5xl", sortOrder: 21 },
      { value: "L-2XL", slug: "l-2xl", sortOrder: 22 },
      { value: "M-L", slug: "m-l", sortOrder: 23 },
      { value: "XL-XXL", slug: "xl-xxl", sortOrder: 24 },
      { value: "XXXL-4XL", slug: "xxxl-4xl", sortOrder: 25 },
      { value: "Universal", slug: "universal", sortOrder: 26 },
      { value: "Free Size", slug: "free-size", sortOrder: 27 },
      { value: "Standard", slug: "standard", sortOrder: 28 },
      { value: "3.5m", slug: "3-5m", sortOrder: 29 },
      { value: "4m", slug: "4m", sortOrder: 30 },
      { value: "5m", slug: "5m", sortOrder: 31 },
      { value: "3.5m Cut", slug: "3-5m-cut", sortOrder: 32 }
    ]
  },
  {
    name: "Colour",
    slug: "colour",
    type: AttributeType.COLOR_SWATCH,
    sortOrder: 2,
    values: [
      { value: "White", slug: "white", hexCode: "#FFFFFF", sortOrder: 1 },
      { value: "Midnight Navy", slug: "midnight-navy", hexCode: "#0B1F3A", sortOrder: 2 },
      { value: "Clinical Teal", slug: "clinical-teal", hexCode: "#0F766E", sortOrder: 3 },
      { value: "Peacock Green", slug: "peacock-green", hexCode: "#005F69", sortOrder: 4 },
      { value: "Camel", slug: "camel", hexCode: "#C19A6B", sortOrder: 5 },
      { value: "Maroon", slug: "maroon", hexCode: "#800000", sortOrder: 6 },
      { value: "Wine", slug: "wine", hexCode: "#722F37", sortOrder: 7 },
      { value: "Red", slug: "red", hexCode: "#DC2626", sortOrder: 8 },
      { value: "Blue", slug: "blue", hexCode: "#2563EB", sortOrder: 9 },
      { value: "Sky Blue", slug: "sky-blue", hexCode: "#87CEEB", sortOrder: 10 },
      { value: "Royal Blue", slug: "royal-blue", hexCode: "#4169E1", sortOrder: 11 },
      { value: "Bottle Green", slug: "bottle-green", hexCode: "#006A4E", sortOrder: 12 },
      { value: "Olive Green", slug: "olive-green", hexCode: "#556B2F", sortOrder: 13 },
      { value: "Grey", slug: "grey", hexCode: "#6B7280", sortOrder: 14 },
      { value: "Black", slug: "black", hexCode: "#111827", sortOrder: 15 },
      { value: "Burgundy", slug: "burgundy", hexCode: "#800020", sortOrder: 16 },
      { value: "Yellow", slug: "yellow", hexCode: "#FACC15", sortOrder: 17 },
      { value: "Pink", slug: "pink", hexCode: "#EC4899", sortOrder: 18 },
      { value: "Baby Pink", slug: "baby-pink", hexCode: "#F9A8D4", sortOrder: 19 },
      { value: "Purple", slug: "purple", hexCode: "#7C3AED", sortOrder: 20 },
      { value: "Navy Blue", slug: "navy-blue", hexCode: "#1E3A8A", sortOrder: 21 },
      { value: "Green", slug: "green", hexCode: "#16A34A", sortOrder: 22 }
    ]
  },
  {
    name: "Material",
    slug: "material",
    type: AttributeType.SELECT,
    sortOrder: 3,
    values: [
      { value: "Pure Cotton", slug: "pure-cotton", sortOrder: 1 },
      { value: "Cotton Mix", slug: "cotton-mix", sortOrder: 2 },
      { value: "Poly-Cotton", slug: "poly-cotton", sortOrder: 3 },
      { value: "Woollen Blend", slug: "woollen-blend", sortOrder: 4 },
      { value: "Acrylic", slug: "acrylic", sortOrder: 5 },
      { value: "Metal/PVC", slug: "metal-pvc", sortOrder: 6 },
      { value: "Glass", slug: "glass", sortOrder: 7 }
    ]
  },
  {
    name: "Fitting",
    slug: "fitting",
    type: AttributeType.SELECT,
    sortOrder: 4,
    values: [
      { value: "Regular Fit", slug: "regular-fit", sortOrder: 1 },
      { value: "Slim Fit", slug: "slim-fit", sortOrder: 2 },
      { value: "Unisex", slug: "unisex", sortOrder: 3 },
      { value: "Ladies Fit", slug: "ladies-fit", sortOrder: 4 }
    ]
  }
];
var NAMEPLATE_CATEGORY_MAPPINGS = DEFAULT_NAMEPLATE_CONFIG.categories;
var INITIAL_PRODUCTS = [
  // 1. Regular Female Designer Apron – Half Sleeves, Touch Button (30-44, 48; no 46)
  {
    name: "Regular Female Designer Apron \u2013 Half Sleeves, Touch Button",
    slug: "half-sleeve-designer-doctor-apron",
    categorySlug: "doctor-aprons",
    professionSlugs: ["doctors", "dental"],
    materialSlug: "poly-cotton",
    fittingSlug: "ladies-fit",
    shortDescription: "Tailored female designer half-sleeve apron with convenient touch button closure.",
    basePrice: "520.00",
    status: PublishStatus.PUBLISHED,
    isCustomisable: true,
    isFeatured: true,
    variants: [
      { size: "30", price: "520.00" },
      { size: "32", price: "520.00" },
      { size: "34", price: "540.00" },
      { size: "36", price: "540.00" },
      { size: "38", price: "550.00" },
      { size: "40", price: "550.00" },
      { size: "42", price: "560.00" },
      { size: "44", price: "560.00" },
      { size: "48", price: "600.00" }
    ].map(({ size, price }) => ({
      sku: `AG-ADS-HS-${size}`,
      title: `White / Size ${size}`,
      price,
      stock: 30,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: "white" },
        { attributeSlug: "size", valueSlug: size }
      ]
    }))
  },
  // 2. Full Sleeves Female Designer Apron (32-44)
  {
    name: "Full Sleeves Female Designer Apron",
    slug: "full-sleeves-female-designer-apron",
    categorySlug: "doctor-aprons",
    professionSlugs: ["doctors", "dental"],
    materialSlug: "poly-cotton",
    fittingSlug: "ladies-fit",
    shortDescription: "Full-sleeve tailored female designer apron for clinical consultations.",
    basePrice: "530.00",
    status: PublishStatus.PUBLISHED,
    isCustomisable: true,
    variants: [
      { size: "32", price: "530.00" },
      { size: "34", price: "550.00" },
      { size: "36", price: "550.00" },
      { size: "38", price: "560.00" },
      { size: "40", price: "560.00" },
      { size: "42", price: "600.00" },
      { size: "44", price: "600.00" }
    ].map(({ size, price }) => ({
      sku: `AG-ADS-FS-${size}`,
      title: `White / Size ${size}`,
      price,
      stock: 30,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: "white" },
        { attributeSlug: "size", valueSlug: size }
      ]
    }))
  },
  // 3. Full Sleeves Regular Cloth Male Apron – Big Button (34-48; no 32)
  {
    name: "Full Sleeves Regular Cloth Male Apron \u2013 Big Button",
    slug: "full-sleeves-regular-male-apron",
    categorySlug: "doctor-aprons",
    professionSlugs: ["doctors", "dental", "students"],
    materialSlug: "cotton-mix",
    fittingSlug: "regular-fit",
    shortDescription: "Full-sleeve regular cloth male doctor apron with durable big button closure.",
    basePrice: "550.00",
    status: PublishStatus.PUBLISHED,
    isCustomisable: true,
    variants: [
      { size: "34", price: "550.00" },
      { size: "36", price: "550.00" },
      { size: "38", price: "560.00" },
      { size: "40", price: "560.00" },
      { size: "42", price: "600.00" },
      { size: "44", price: "600.00" },
      { size: "46", price: "650.00" },
      { size: "48", price: "650.00" }
    ].map(({ size, price }) => ({
      sku: `AG-ARM-FS-${size}`,
      title: `White / Size ${size}`,
      price,
      stock: 30,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: "white" },
        { attributeSlug: "size", valueSlug: size }
      ]
    }))
  },
  // 4. Full Sleeves Knee-Length Cotton Medico Industrial Apron
  {
    name: "Full Sleeves Knee-Length Cotton Medico Industrial Apron",
    slug: "industrial-safety-coat",
    categorySlug: "doctor-aprons",
    professionSlugs: ["doctors", "nursing-staff", "paramedical-ot", "industrial"],
    materialSlug: "pure-cotton",
    fittingSlug: "regular-fit",
    shortDescription: "Knee-length full-sleeve cotton apron for doctors, nursing, paramedical and industrial use.",
    basePrice: "600.00",
    status: PublishStatus.PUBLISHED,
    isCustomisable: true,
    variants: [
      { sku: "AG-IND-KNE-ML", title: "White / M-L", price: "600.00", sizeSlug: "m-l" },
      { sku: "AG-IND-KNE-XLXXL", title: "White / XL-XXL", price: "650.00", sizeSlug: "xl-xxl" },
      { sku: "AG-IND-KNE-3X4X", title: "White / XXXL-4XL", price: "700.00", sizeSlug: "xxxl-4xl" }
    ].map(({ sku, title, price, sizeSlug }) => ({
      sku,
      title,
      price,
      stock: 30,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: "white" },
        { attributeSlug: "size", valueSlug: sizeSlug }
      ]
    }))
  },
  // 5. Female Pure Cotton Apron – Half Sleeves (32-44)
  {
    name: "Female Pure Cotton Apron \u2013 Half Sleeves",
    slug: "half-sleeve-pure-cotton-doctor-apron",
    categorySlug: "doctor-aprons",
    professionSlugs: ["doctors", "dental", "students"],
    materialSlug: "pure-cotton",
    fittingSlug: "ladies-fit",
    shortDescription: "100% breathable pure cotton half-sleeve female doctor apron with 3 utility pockets.",
    basePrice: "600.00",
    status: PublishStatus.PUBLISHED,
    isCustomisable: true,
    isFeatured: true,
    variants: [
      { size: "32", price: "600.00" },
      { size: "34", price: "650.00" },
      { size: "36", price: "650.00" },
      { size: "38", price: "680.00" },
      { size: "40", price: "680.00" },
      { size: "42", price: "700.00" },
      { size: "44", price: "700.00" }
    ].map(({ size, price }) => ({
      sku: `AG-APC-HS-${size}`,
      title: `White / Size ${size}`,
      price,
      stock: 40,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: "white" },
        { attributeSlug: "size", valueSlug: size }
      ]
    }))
  },
  // 6. Gents Pure Cotton Apron – Half Sleeves, Big Button (32-44)
  {
    name: "Gents Pure Cotton Apron \u2013 Half Sleeves, Big Button",
    slug: "gents-pure-cotton-apron-half-sleeves",
    categorySlug: "doctor-aprons",
    professionSlugs: ["doctors", "dental", "students"],
    materialSlug: "pure-cotton",
    fittingSlug: "regular-fit",
    shortDescription: "100% pure cotton half-sleeve gents doctor apron with big button front.",
    basePrice: "600.00",
    status: PublishStatus.PUBLISHED,
    isCustomisable: true,
    variants: [
      { size: "32", price: "600.00" },
      { size: "34", price: "650.00" },
      { size: "36", price: "650.00" },
      { size: "38", price: "680.00" },
      { size: "40", price: "680.00" },
      { size: "42", price: "700.00" },
      { size: "44", price: "700.00" }
    ].map(({ size, price }) => ({
      sku: `AG-GPC-HS-${size}`,
      title: `White / Size ${size}`,
      price,
      stock: 35,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: "white" },
        { attributeSlug: "size", valueSlug: size }
      ]
    }))
  },
  // 7. Female Cotton Mix Apron – Half Sleeves (30-48)
  {
    name: "Female Cotton Mix Apron \u2013 Half Sleeves",
    slug: "half-sleeve-cotton-mix-doctor-apron",
    categorySlug: "doctor-aprons",
    professionSlugs: ["doctors", "students", "paramedical-ot"],
    materialSlug: "cotton-mix",
    fittingSlug: "ladies-fit",
    shortDescription: "Wrinkle-resistant cotton-mix half-sleeve female apron built for long clinical shifts.",
    basePrice: "320.00",
    status: PublishStatus.PUBLISHED,
    isCustomisable: true,
    isFeatured: true,
    variants: [
      { size: "30", price: "320.00" },
      { size: "32", price: "320.00" },
      { size: "34", price: "340.00" },
      { size: "36", price: "340.00" },
      { size: "38", price: "360.00" },
      { size: "40", price: "360.00" },
      { size: "42", price: "380.00" },
      { size: "44", price: "380.00" },
      { size: "46", price: "400.00" },
      { size: "48", price: "400.00" }
    ].map(({ size, price }) => ({
      sku: `AG-ACM-HS-${size}`,
      title: `White / Size ${size}`,
      price,
      stock: 50,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: "white" },
        { attributeSlug: "size", valueSlug: size }
      ]
    }))
  },
  // 8. Gents Cotton Mix Apron – Half Sleeves, Big Button (30-48)
  {
    name: "Gents Cotton Mix Apron \u2013 Half Sleeves, Big Button",
    slug: "gents-cotton-mix-apron-half-sleeves",
    categorySlug: "doctor-aprons",
    professionSlugs: ["doctors", "students", "paramedical-ot"],
    materialSlug: "cotton-mix",
    fittingSlug: "regular-fit",
    shortDescription: "Durable cotton-mix half-sleeve gents apron with big button closure.",
    basePrice: "320.00",
    status: PublishStatus.PUBLISHED,
    isCustomisable: true,
    variants: [
      { size: "30", price: "320.00" },
      { size: "32", price: "320.00" },
      { size: "34", price: "340.00" },
      { size: "36", price: "340.00" },
      { size: "38", price: "360.00" },
      { size: "40", price: "360.00" },
      { size: "42", price: "380.00" },
      { size: "44", price: "380.00" },
      { size: "46", price: "400.00" },
      { size: "48", price: "400.00" }
    ].map(({ size, price }) => ({
      sku: `AG-GCM-HS-${size}`,
      title: `White / Size ${size}`,
      price,
      stock: 45,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: "white" },
        { attributeSlug: "size", valueSlug: size }
      ]
    }))
  },
  // 9. Dental Apron – Ladies & Gents (Long Sleeves, Button)
  {
    name: "Dental Apron \u2013 Ladies & Gents (Long Sleeves, Button)",
    slug: "dental-apron-long-sleeves",
    categorySlug: "doctor-aprons",
    professionSlugs: ["dental", "doctors"],
    materialSlug: "pure-cotton",
    fittingSlug: "unisex",
    shortDescription: "Long sleeves with button closure \u2014 uniform design for both ladies and gents dental professionals.",
    basePrice: "610.00",
    status: PublishStatus.PUBLISHED,
    isCustomisable: true,
    variants: [
      { size: "36", price: "610.00" },
      { size: "38", price: "610.00" },
      { size: "40", price: "630.00" },
      { size: "42", price: "650.00" },
      { size: "44", price: "650.00" }
    ].map(({ size, price }) => ({
      sku: `AG-DEN-LS-${size}`,
      title: `White / Size ${size}`,
      price,
      stock: 30,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: "white" },
        { attributeSlug: "size", valueSlug: size }
      ]
    }))
  },
  // 10. Student Apron – Half Sleeves, Button
  {
    name: "Student Apron \u2013 Half Sleeves, Button",
    slug: "medical-student-lab-apron",
    categorySlug: "doctor-aprons",
    professionSlugs: ["students"],
    materialSlug: "cotton-mix",
    fittingSlug: "regular-fit",
    shortDescription: "Half-sleeve student lab apron with button closure for MBBS, nursing and allied health practicals.",
    basePrice: "280.00",
    status: PublishStatus.PUBLISHED,
    isCustomisable: true,
    variants: [
      { size: "30", price: "280.00" },
      { size: "32", price: "280.00" },
      { size: "34", price: "300.00" },
      { size: "36", price: "300.00" },
      { size: "38", price: "320.00" },
      { size: "40", price: "320.00" }
    ].map(({ size, price }) => ({
      sku: `AG-STU-LAB-${size}`,
      title: `White / Size ${size}`,
      price,
      stock: 60,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: "white" },
        { attributeSlug: "size", valueSlug: size }
      ]
    }))
  },
  // 11. Female Nursing Uniform (Top + Salwar)
  {
    name: "Female Nursing Uniform (Top + Salwar)",
    slug: "stitched-nursing-uniform",
    categorySlug: "nursing-uniforms",
    professionSlugs: ["nursing-staff"],
    materialSlug: "poly-cotton",
    fittingSlug: "ladies-fit",
    shortDescription: "Stitched female nursing uniform Top + Salwar set in Camel and Clinical White.",
    basePrice: "1050.00",
    status: PublishStatus.PUBLISHED,
    isCustomisable: true,
    isFeatured: true,
    variants: [
      ...["Camel", "White"].flatMap(
        (colour) => [
          { label: "S/M", slug: "s-m", price: "1050.00" },
          { label: "L-2XL", slug: "l-2xl", price: "1100.00" },
          { label: "3XL-5XL", slug: "3xl-5xl", price: "1150.00" }
        ].map(({ label, slug, price }) => ({
          sku: `AG-FNUR-${colour === "Camel" ? "CML" : "WHT"}-${slug.toUpperCase()}`,
          title: `${colour} / ${label}`,
          price,
          stock: 30,
          attributeValues: [
            { attributeSlug: "colour", valueSlug: colour.toLowerCase() },
            { attributeSlug: "size", valueSlug: slug }
          ]
        }))
      )
    ]
  },
  // 12. Gents Nursing Uniform – Shirt (Collar)
  {
    name: "Gents Nursing Uniform \u2013 Shirt (Collar)",
    slug: "gents-nursing-uniform-shirt",
    categorySlug: "nursing-uniforms",
    professionSlugs: ["nursing-staff"],
    materialSlug: "poly-cotton",
    fittingSlug: "regular-fit",
    shortDescription: "Camel gents nursing collar shirt. Pair with matching Gents Nursing Pant for \u20B91,710 set.",
    basePrice: "950.00",
    status: PublishStatus.PUBLISHED,
    isCustomisable: true,
    variants: ["34", "36", "38", "40", "42", "44"].map((size) => ({
      sku: `AG-GNUR-SHIRT-${size}`,
      title: `Camel / Size ${size}`,
      price: "950.00",
      stock: 30,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: "camel" },
        { attributeSlug: "size", valueSlug: size }
      ]
    }))
  },
  // 13. Gents Nursing Uniform – Pant
  {
    name: "Gents Nursing Uniform \u2013 Pant",
    slug: "gents-nursing-uniform-pant",
    categorySlug: "nursing-uniforms",
    professionSlugs: ["nursing-staff"],
    materialSlug: "poly-cotton",
    fittingSlug: "regular-fit",
    shortDescription: "Camel gents nursing trouser (42 inches pant length). Sold alone (\u20B9860) or in Shirt + Pant set (\u20B91,710).",
    basePrice: "860.00",
    status: PublishStatus.PUBLISHED,
    isCustomisable: true,
    variants: ["30", "32", "34", "36", "38", "40"].map((size) => ({
      sku: `AG-GNUR-PANT-${size}`,
      title: `Camel / Size ${size}`,
      price: "860.00",
      stock: 30,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: "camel" },
        { attributeSlug: "size", valueSlug: size }
      ]
    }))
  },
  // 14. Scrub Suit / OT Dress (Top + Pyjama)
  {
    name: "Scrub Suit / OT Dress (Top + Pyjama)",
    slug: "scrub-suit-ot-dress",
    categorySlug: "scrubs-ot-dress",
    professionSlugs: ["doctors", "paramedical-ot", "nursing-staff", "dental"],
    materialSlug: "poly-cotton",
    fittingSlug: "unisex",
    shortDescription: "Stitched-to-order OT scrub top and pyjama set in 5 clinical colours for Ladies and Gents.",
    basePrice: "950.00",
    status: PublishStatus.PUBLISHED,
    isCustomisable: true,
    isFeatured: true,
    variants: [
      { colour: "Peacock Green", colourSlug: "peacock-green", code: "PKG" },
      { colour: "Grey", colourSlug: "grey", code: "GRY" },
      { colour: "Blue", colourSlug: "blue", code: "BLU" },
      { colour: "Midnight Navy", colourSlug: "midnight-navy", code: "NVY" },
      { colour: "Wine", colourSlug: "wine", code: "WIN" }
    ].flatMap(
      ({ colour, colourSlug, code }) => [
        { label: "S/M", slug: "s-m", price: "950.00", stock: 35 },
        { label: "L/XL", slug: "l-xl", price: "1000.00", stock: 35 },
        { label: "2XL/3XL", slug: "2xl-3xl", price: "1050.00", stock: 25 },
        { label: "4XL/5XL", slug: "4xl-5xl", price: "1150.00", stock: 20 }
      ].map(({ label, slug, price, stock }) => ({
        sku: `AG-SCR-${code}-${slug.toUpperCase()}`,
        title: `${colour} / ${label}`,
        price,
        stock,
        attributeValues: [
          { attributeSlug: "colour", valueSlug: colourSlug },
          { attributeSlug: "size", valueSlug: slug }
        ]
      }))
    )
  },
  // 15. Sweater (Navy Blue only)
  {
    name: "Hospital Uniform Sweater",
    slug: "hospital-uniform-sweater",
    categorySlug: "sweaters",
    professionSlugs: ["doctors", "nursing-staff", "paramedical-ot"],
    materialSlug: "woollen-blend",
    fittingSlug: "unisex",
    shortDescription: "Navy Blue woollen-blend hospital uniform sweater for Ladies and Gents.",
    basePrice: "1050.00",
    status: PublishStatus.PUBLISHED,
    variants: [
      { label: "S/M", slug: "s-m", price: "1050.00" },
      { label: "L/XL", slug: "l-xl", price: "1050.00" },
      { label: "2XL", slug: "2xl", price: "1100.00" }
    ].map(({ label, slug, price }) => ({
      sku: `AG-SWT-NVY-${slug.toUpperCase()}`,
      title: `Midnight Navy / ${label}`,
      price,
      stock: 25,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: "midnight-navy" },
        { attributeSlug: "size", valueSlug: slug }
      ]
    }))
  },
  // 16. ID Card Holder (₹25)
  {
    name: "ID Card Holder",
    slug: "id-card-holder",
    categorySlug: "accessories",
    professionSlugs: ["doctors", "nursing-staff", "paramedical-ot", "students", "industrial"],
    materialSlug: "metal-pvc",
    fittingSlug: "unisex",
    shortDescription: "Protective hospital ID badge holder in White, Black, and Red.",
    basePrice: "25.00",
    status: PublishStatus.PUBLISHED,
    variants: [
      { colour: "White", colourSlug: "white", code: "WHT" },
      { colour: "Black", colourSlug: "black", code: "BLK" },
      { colour: "Red", colourSlug: "red", code: "RED" }
    ].map(({ colour, colourSlug, code }) => ({
      sku: `AG-IDH-${code}`,
      title: `${colour} / Universal`,
      price: "25.00",
      stock: 250,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: colourSlug },
        { attributeSlug: "size", valueSlug: "universal" }
      ]
    }))
  },
  // 17. ID Card Lace (₹150, customisable)
  {
    name: "ID Card Lace",
    slug: "id-card-lanyard-with-holder",
    categorySlug: "accessories",
    professionSlugs: ["doctors", "nursing-staff", "paramedical-ot", "students", "industrial"],
    materialSlug: "metal-pvc",
    fittingSlug: "unisex",
    shortDescription: "Hospital ID card lace available in all colours with optional custom name or logo printing.",
    basePrice: "150.00",
    status: PublishStatus.PUBLISHED,
    isCustomisable: true,
    variants: [
      { colour: "Midnight Navy", colourSlug: "midnight-navy", code: "NVY" },
      { colour: "Clinical Teal", colourSlug: "clinical-teal", code: "TEL" },
      { colour: "Maroon", colourSlug: "maroon", code: "MRN" },
      { colour: "Red", colourSlug: "red", code: "RED" },
      { colour: "Black", colourSlug: "black", code: "BLK" }
    ].map(({ colour, colourSlug, code }) => ({
      sku: `AG-ACC-LAN-${code}`,
      title: `${colour} / Standard`,
      price: "150.00",
      stock: 200,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: colourSlug },
        { attributeSlug: "size", valueSlug: "standard" }
      ]
    }))
  },
  // 18. Custom Engraved Name Plate (Safety Pin or Magnetic +₹50)
  {
    name: "Custom Engraved Name Plate",
    slug: "custom-engraved-name-plate",
    categorySlug: "name-plates",
    professionSlugs: ["doctors", "nursing-staff", "paramedical-ot", "dental", "students"],
    materialSlug: "acrylic",
    fittingSlug: "unisex",
    shortDescription: "Profession-coded engraved name plate in Acrylic (\u20B9150), Acrylic Coated (\u20B9250) or Brass Coated (\u20B9350) with Safety Pin or Magnetic (+\u20B950).",
    basePrice: "150.00",
    status: PublishStatus.PUBLISHED,
    isCustomisable: true,
    codAllowed: false,
    isFeatured: true,
    variants: [
      {
        sku: "AG-NP-STD-PIN",
        title: "Acrylic / Safety Pin",
        price: "150.00",
        stock: 500,
        attributeValues: [
          { attributeSlug: "material", valueSlug: "acrylic" },
          { attributeSlug: "size", valueSlug: "standard" }
        ]
      },
      {
        sku: "AG-NP-STD-MAG",
        title: "Acrylic / Magnetic",
        price: "200.00",
        stock: 500,
        attributeValues: [
          { attributeSlug: "material", valueSlug: "acrylic" },
          { attributeSlug: "size", valueSlug: "standard" }
        ]
      },
      {
        sku: "AG-NP-GLS-MAG",
        title: "Glass Finish / Magnetic",
        price: "250.00",
        stock: 500,
        attributeValues: [
          { attributeSlug: "material", valueSlug: "glass" },
          { attributeSlug: "size", valueSlug: "standard" }
        ]
      }
    ]
  },
  // 19. Socks (₹75 per pair, White & Camel)
  {
    name: "Medical Uniform Socks",
    slug: "medical-uniform-socks",
    categorySlug: "accessories",
    professionSlugs: ["doctors", "nursing-staff", "paramedical-ot", "students"],
    materialSlug: "pure-cotton",
    fittingSlug: "unisex",
    shortDescription: "Breathable free-size uniform socks for daily hospital shifts (\u20B975 per pair).",
    basePrice: "75.00",
    status: PublishStatus.PUBLISHED,
    variants: [
      { colour: "White", colourSlug: "white", code: "WHT" },
      { colour: "Camel", colourSlug: "camel", code: "CML" }
    ].map(({ colour, colourSlug, code }) => ({
      sku: `AG-SCK-${code}-FS`,
      title: `${colour} / Free Size`,
      price: "75.00",
      stock: 150,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: colourSlug },
        { attributeSlug: "size", valueSlug: "free-size" }
      ]
    }))
  },
  // 20. Female Dress Material (Uniform Cloth - 5m @ ₹150/m = ₹750)
  {
    name: "Female Dress Material (Uniform Cloth)",
    slug: "female-dress-material",
    categorySlug: "uniform-fabric",
    professionSlugs: ["nursing-staff"],
    materialSlug: "poly-cotton",
    fittingSlug: "ladies-fit",
    shortDescription: "Standard 5-metre unstitched female uniform dress material (\u20B9150/metre \xB7 \u20B9750 per 5m piece).",
    basePrice: "750.00",
    status: PublishStatus.PUBLISHED,
    variants: [
      { colour: "Camel", colourSlug: "camel", code: "CML" },
      { colour: "White", colourSlug: "white", code: "WHT" }
    ].map(({ colour, colourSlug, code }) => ({
      sku: `AG-FAB-FEM-${code}-5M`,
      title: `${colour} / 5m`,
      price: "750.00",
      stock: 40,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: colourSlug },
        { attributeSlug: "size", valueSlug: "5m" }
      ]
    }))
  },
  // 21. Gents Dress Material (Uniform Cloth - ₹250/m: 3.5m=875, 4m=1000, 5m=1250)
  {
    name: "Gents Dress Material (Uniform Cloth)",
    slug: "gents-dress-material",
    categorySlug: "uniform-fabric",
    professionSlugs: ["nursing-staff", "doctors"],
    materialSlug: "poly-cotton",
    fittingSlug: "regular-fit",
    shortDescription: "Camel gents uniform cloth at \u20B9250 per metre. Choose 3.5m (\u20B9875), 4m (\u20B91,000), or 5m (\u20B91,250).",
    basePrice: "875.00",
    status: PublishStatus.PUBLISHED,
    variants: [
      { sku: "AG-FAB-GNT-CML-35M", title: "Camel / 3.5m", price: "875.00", sizeSlug: "3-5m" },
      { sku: "AG-FAB-GNT-CML-4M", title: "Camel / 4m", price: "1000.00", sizeSlug: "4m" },
      { sku: "AG-FAB-GNT-CML-5M", title: "Camel / 5m", price: "1250.00", sizeSlug: "5m" }
    ].map(({ sku, title, price, sizeSlug }) => ({
      sku,
      title,
      price,
      stock: 40,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: "camel" },
        { attributeSlug: "size", valueSlug: sizeSlug }
      ]
    }))
  },
  // 22. Surgical Cap (₹75, "Buy together" on Scrub Suit page)
  {
    name: "Surgical Cap",
    slug: "surgical-cap",
    categorySlug: "scrubs-ot-dress",
    professionSlugs: ["doctors", "paramedical-ot", "nursing-staff"],
    materialSlug: "pure-cotton",
    fittingSlug: "unisex",
    shortDescription: "Lightweight breathable OT surgical cap (5.5 inch width \xD7 11 inch length) with adjustable back tie-string (no elastic). Ideal companion with Scrub Suit / OT Dress.",
    basePrice: "75.00",
    status: PublishStatus.PUBLISHED,
    variants: [
      { colour: "Yellow", colourSlug: "yellow", code: "YLW" },
      { colour: "Pink", colourSlug: "pink", code: "PNK" },
      { colour: "Baby Pink", colourSlug: "baby-pink", code: "BPK" },
      { colour: "Purple", colourSlug: "purple", code: "PRP" },
      { colour: "Blue", colourSlug: "blue", code: "BLU" },
      { colour: "Navy Blue", colourSlug: "navy-blue", code: "NVY" },
      { colour: "Green", colourSlug: "green", code: "GRN" }
    ].map(({ colour, colourSlug, code }) => ({
      sku: `AG-OT-CAP-${code}`,
      title: `${colour} / 5.5"\xD711" Tie-Back`,
      price: "75.00",
      stock: 100,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: colourSlug },
        { attributeSlug: "size", valueSlug: "standard" }
      ]
    }))
  }
];
function createSeedPasswordHash(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}
async function seedDatabase(client) {
  const permissionMap = /* @__PURE__ */ new Map();
  for (const perm of PERMISSIONS) {
    const record = await client.permission.upsert({
      where: { code: perm.code },
      update: { module: perm.module, description: perm.description },
      create: { code: perm.code, module: perm.module, description: perm.description }
    });
    permissionMap.set(perm.code, record.id);
  }
  const roleMap = /* @__PURE__ */ new Map();
  for (const role of ROLES) {
    const record = await client.role.upsert({
      where: { code: role.code },
      update: { name: role.name, description: role.description, isSystem: role.isSystem },
      create: { code: role.code, name: role.name, description: role.description, isSystem: role.isSystem }
    });
    roleMap.set(role.code, record.id);
    const permCodes = ROLE_PERMISSION_MAP[role.code] ?? [];
    for (const permCode of permCodes) {
      const permId = permissionMap.get(permCode);
      if (!permId) continue;
      await client.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: record.id, permissionId: permId } },
        update: {},
        create: { roleId: record.id, permissionId: permId }
      });
    }
  }
  const ownerEmail = "owner@anamikagarments.in";
  const ownerUser = await client.user.upsert({
    where: { email: ownerEmail },
    update: { name: "Anamika Owner" },
    create: {
      email: ownerEmail,
      name: "Anamika Owner",
      passwordHash: createSeedPasswordHash(process.env.SEED_OWNER_PASSWORD || "ChangeMeImmediately!2026")
    }
  });
  const ownerRoleId = roleMap.get("OWNER");
  if (ownerRoleId) {
    await client.userRole.upsert({
      where: { userId_roleId: { userId: ownerUser.id, roleId: ownerRoleId } },
      update: {},
      create: { userId: ownerUser.id, roleId: ownerRoleId }
    });
  }
  const categoryMap = /* @__PURE__ */ new Map();
  for (const cat of CATEGORIES) {
    const record = await client.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, description: cat.description, sortOrder: cat.sortOrder },
      create: { name: cat.name, slug: cat.slug, description: cat.description, sortOrder: cat.sortOrder }
    });
    categoryMap.set(cat.slug, record.id);
  }
  const professionMap = /* @__PURE__ */ new Map();
  for (const prof of PROFESSIONS) {
    const record = await client.profession.upsert({
      where: { slug: prof.slug },
      update: { name: prof.name, description: prof.description, sortOrder: prof.sortOrder },
      create: { name: prof.name, slug: prof.slug, description: prof.description, sortOrder: prof.sortOrder }
    });
    professionMap.set(prof.slug, record.id);
  }
  const attributeMap = /* @__PURE__ */ new Map();
  const attributeValueMap = /* @__PURE__ */ new Map();
  for (const attr of ATTRIBUTES) {
    const attrRecord = await client.attribute.upsert({
      where: { slug: attr.slug },
      update: { name: attr.name, type: attr.type, sortOrder: attr.sortOrder },
      create: { name: attr.name, slug: attr.slug, type: attr.type, sortOrder: attr.sortOrder }
    });
    attributeMap.set(attr.slug, attrRecord.id);
    for (const val of attr.values) {
      const valRecord = await client.attributeValue.upsert({
        where: { attributeId_slug: { attributeId: attrRecord.id, slug: val.slug } },
        update: { value: val.value, hexCode: val.hexCode ?? null, sortOrder: val.sortOrder },
        create: {
          attributeId: attrRecord.id,
          value: val.value,
          slug: val.slug,
          hexCode: val.hexCode ?? null,
          sortOrder: val.sortOrder
        }
      });
      attributeValueMap.set(`${attr.slug}:${val.slug}`, valRecord.id);
    }
  }
  for (const prod of INITIAL_PRODUCTS) {
    const product = await client.product.upsert({
      where: { slug: prod.slug },
      update: {
        name: prod.name,
        shortDescription: prod.shortDescription,
        basePrice: prod.basePrice,
        status: prod.status,
        isCustomisable: prod.isCustomisable ?? false,
        codAllowed: prod.codAllowed ?? true,
        isFeatured: prod.isFeatured ?? false
      },
      create: {
        name: prod.name,
        slug: prod.slug,
        shortDescription: prod.shortDescription,
        basePrice: prod.basePrice,
        status: prod.status,
        isCustomisable: prod.isCustomisable ?? false,
        codAllowed: prod.codAllowed ?? true,
        isFeatured: prod.isFeatured ?? false
      }
    });
    const catId = categoryMap.get(prod.categorySlug);
    if (catId) {
      await client.productCategory.upsert({
        where: { productId_categoryId: { productId: product.id, categoryId: catId } },
        update: { isPrimary: true },
        create: { productId: product.id, categoryId: catId, isPrimary: true }
      });
    }
    for (const profSlug of prod.professionSlugs) {
      const profId = professionMap.get(profSlug);
      if (!profId) continue;
      await client.productProfession.upsert({
        where: { productId_professionId: { productId: product.id, professionId: profId } },
        update: {},
        create: { productId: product.id, professionId: profId }
      });
    }
    const productAttrSlugs = /* @__PURE__ */ new Set(["material", "fitting"]);
    const productAttrValKeys = /* @__PURE__ */ new Set([
      `material:${prod.materialSlug}`,
      `fitting:${prod.fittingSlug}`
    ]);
    for (const v of prod.variants) {
      for (const ref of v.attributeValues) {
        productAttrSlugs.add(ref.attributeSlug);
        productAttrValKeys.add(`${ref.attributeSlug}:${ref.valueSlug}`);
      }
    }
    let attrSort = 1;
    for (const attrSlug of productAttrSlugs) {
      const attributeId = attributeMap.get(attrSlug);
      if (!attributeId) continue;
      await client.productAttribute.upsert({
        where: { productId_attributeId: { productId: product.id, attributeId } },
        update: { sortOrder: attrSort },
        create: { productId: product.id, attributeId, sortOrder: attrSort }
      });
      attrSort += 1;
    }
    for (const valKey of productAttrValKeys) {
      const attributeValueId = attributeValueMap.get(valKey);
      if (!attributeValueId) continue;
      await client.productAttributeValue.upsert({
        where: { productId_attributeValueId: { productId: product.id, attributeValueId } },
        update: {},
        create: { productId: product.id, attributeValueId }
      });
    }
    for (const v of prod.variants) {
      const variant = await client.productVariant.upsert({
        where: { sku: v.sku },
        update: { title: v.title, price: v.price, productId: product.id },
        create: {
          productId: product.id,
          sku: v.sku,
          title: v.title,
          price: v.price
        }
      });
      for (const ref of v.attributeValues) {
        const attributeValueId = attributeValueMap.get(`${ref.attributeSlug}:${ref.valueSlug}`);
        if (!attributeValueId) continue;
        await client.variantAttributeValue.upsert({
          where: { variantId_attributeValueId: { variantId: variant.id, attributeValueId } },
          update: {},
          create: { variantId: variant.id, attributeValueId }
        });
      }
      const existingInventory = await client.inventory.findUnique({
        where: { variantId: variant.id }
      });
      if (!existingInventory) {
        await client.inventory.create({
          data: {
            variantId: variant.id,
            quantityOnHand: v.stock,
            reservedQuantity: 0
          }
        });
        await client.stockMovement.create({
          data: {
            variantId: variant.id,
            type: StockMovementType.INITIAL,
            quantityDelta: v.stock,
            referenceType: "SEED",
            notes: "Initial seed stock",
            createdById: ownerUser.id
          }
        });
      }
    }
  }
  const storeSettings = [
    {
      key: "nameplate_config",
      description: "11 Name Plate category-colour mappings and surcharges",
      valueJson: JSON.stringify(DEFAULT_NAMEPLATE_CONFIG)
    },
    {
      key: "gst_config",
      description: "GST invoicing settings",
      valueJson: JSON.stringify({ enabled: false, defaultRate: 5, hsnApron: "6211" })
    },
    {
      key: "shipping_config",
      description: "Free shipping threshold and flat rate",
      valueJson: JSON.stringify({ freeShippingThreshold: 0, flatRate: 79 })
    }
  ];
  for (const setting of storeSettings) {
    await client.storeSetting.upsert({
      where: { key: setting.key },
      update: { valueJson: setting.valueJson, description: setting.description },
      create: setting
    });
  }
  const existingBranding = await client.storeBranding.findFirst({
    where: { status: BrandingStatus.PUBLISHED }
  });
  if (!existingBranding) {
    await client.storeBranding.create({
      data: {
        status: BrandingStatus.PUBLISHED,
        storeName: "Anamika Garments",
        tagline: "Style | Comfort | Confidence",
        logoUrl: "/images/logo-light.png",
        faviconUrl: "/favicon.png",
        supportEmail: "anamika.cloth@gmail.com",
        publishedAt: /* @__PURE__ */ new Date()
      }
    });
  }
  const existingTheme = await client.storeThemeSettings.findFirst({
    where: { status: BrandingStatus.PUBLISHED }
  });
  if (!existingTheme) {
    await client.storeThemeSettings.create({
      data: {
        status: BrandingStatus.PUBLISHED,
        tokensJson: JSON.stringify(DEFAULT_THEME_TOKENS),
        headingFont: "Poppins",
        bodyFont: "Lato",
        monoFont: "Spline Sans Mono",
        publishedAt: /* @__PURE__ */ new Date()
      }
    });
  }
  if ("testimonial" in client && client.testimonial) {
    const existingTestimonial = await client.testimonial.findFirst();
    if (!existingTestimonial) {
      const seedTestimonials = [
        {
          authorName: "Dr. Sneha Kulkarni",
          authorRole: "Consultant Physician",
          institution: "Pune",
          quote: "The pure cotton half-sleeve aprons hold their crisp structure even after repeated hospital washes. Pockets are deep enough for stethoscopes and notes.",
          rating: 5,
          sortOrder: 1,
          status: PublishStatus.PUBLISHED
        },
        {
          authorName: "Matron Kavita Deshmukh",
          authorRole: "Nursing Superintendent",
          institution: "Nashik",
          quote: "We ordered 65 stitched nursing uniforms and role-coded name plates for our ward team. Consistent sizing across S to 4XL and timely GST billing.",
          rating: 5,
          sortOrder: 2,
          status: PublishStatus.PUBLISHED
        },
        {
          authorName: "Dr. Rohan Mehta",
          authorRole: "Dental & Implant Clinic",
          institution: "Mumbai",
          quote: "The OT scrub suits are breathable for 10-hour clinic days, and the brass-coated magnetic name plates look sharp without damaging coats.",
          rating: 5,
          sortOrder: 3,
          status: PublishStatus.PUBLISHED
        }
      ];
      for (const item of seedTestimonials) {
        await client.testimonial.create({ data: item });
      }
    }
  }
  if ("faq" in client && client.faq) {
    const existingFaq = await client.faq.findFirst();
    if (!existingFaq) {
      const seedFaqs = [
        {
          question: "How do I choose the right size before ordering?",
          answer: "Every garment product page includes a Size Chart modal and you can also view full chest, shoulder, and length measurements on our Size Chart page. Because we have a strict no-replacement / no-return policy, please measure before placing your order.",
          category: "Sizing & Policy",
          sortOrder: 1,
          status: PublishStatus.PUBLISHED
        },
        {
          question: "Can I order a custom name plate with magnetic backing?",
          answer: "Yes. Our Name Plate Studio lets you choose from 11 healthcare role colours (Doctors, Matron, SN, Student, etc.), Brass Coated or Acrylic finishes, Safety Pin or Magnetic fitting, and an optional protective Glass Shield.",
          category: "Name Plates",
          sortOrder: 2,
          status: PublishStatus.PUBLISHED
        },
        {
          question: "Do you accept Cash on Delivery (COD)?",
          answer: "COD is available on eligible standard apparel orders depending on pincode serviceability and order limits. Personalised Name Plates are made-to-order and require prepaid payment via Razorpay.",
          category: "Payments & COD",
          sortOrder: 3,
          status: PublishStatus.PUBLISHED
        },
        {
          question: "How do hospitals and medical colleges place bulk orders?",
          answer: "Use our Bulk Orders page to submit your institution name, required garments, quantities, and custom logo/name embroidery needs. Our institutional desk responds with a GST-ready quotation.",
          category: "Bulk Orders",
          sortOrder: 4,
          status: PublishStatus.PUBLISHED
        }
      ];
      for (const item of seedFaqs) {
        await client.faq.create({ data: item });
      }
    }
  }
  if ("review" in client && client.review) {
    const existingReview = await client.review.findFirst();
    if (!existingReview) {
      const reviewSeeds = [
        {
          slug: "half-sleeve-pure-cotton-apron",
          authorName: "Dr. Aditya Joshi",
          rating: 5,
          title: "Crisp cotton feel for long OPD hours",
          comment: "Ordered size 40 after checking the size chart. Breathable pure cotton fabric and clean stitching.",
          isVerified: true,
          status: PublishStatus.PUBLISHED
        },
        {
          slug: "scrub-suit-ot-dress",
          authorName: "Dr. Meera Nair",
          rating: 5,
          title: "Great fit and colourfast material",
          comment: "The L/XL scrub set fits comfortably during 10-hour OT shifts and washes cleanly without fading.",
          isVerified: true,
          status: PublishStatus.PUBLISHED
        },
        {
          slug: "stitched-nursing-uniform-camel",
          authorName: "Sister Priya Shinde",
          rating: 5,
          title: "Neat tailoring and durable pockets",
          comment: "The camel top and salwar set is well-stitched and matches hospital dress code standards.",
          isVerified: true,
          status: PublishStatus.PUBLISHED
        },
        {
          slug: "name-plate",
          authorName: "Dr. Vikramaditya Rao",
          rating: 5,
          title: "Magnetic clasp holds firmly on coat",
          comment: "Brass-coated finish looks professional and the magnetic backing avoids pin holes on my apron.",
          isVerified: true,
          status: PublishStatus.PUBLISHED
        },
        {
          slug: "half-sleeve-designer-apron-toch-button",
          authorName: "Ananya Verma",
          rating: 4,
          title: "Smart Toch button closure",
          comment: "Very convenient snap buttons and good pocket depth for internship rounds.",
          isVerified: false,
          status: PublishStatus.DRAFT
        }
      ];
      for (const item of reviewSeeds) {
        const prod = await client.product.findUnique({ where: { slug: item.slug } });
        if (prod) {
          await client.review.create({
            data: {
              productId: prod.id,
              authorName: item.authorName,
              rating: item.rating,
              title: item.title,
              comment: item.comment,
              isVerified: item.isVerified,
              status: item.status
            }
          });
        }
      }
    }
  }
}
var isDirectExecution = typeof process !== "undefined" && Array.isArray(process.argv) && process.argv[1] === fileURLToPath(import.meta.url);
if (isDirectExecution) {
  const client = new PrismaClient();
  seedDatabase(client).then(async () => {
    await client.$disconnect();
  }).catch(async (err) => {
    console.error("Seed failed:", err);
    await client.$disconnect();
    process.exit(1);
  });
}
export {
  NAMEPLATE_CATEGORY_MAPPINGS,
  seedDatabase
};
