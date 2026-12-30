export type { RichTextToken } from './rich-text'
export { parseRichText } from './rich-text'

export type {
  LabelPlacement,
  FigurePoint,
  FigureLineStyle,
  FigureSegment,
  FigurePolygon,
  FigureCircle,
  FigureArc,
  FigureAngleMark,
  FigureLengthMark,
  FigureLabel,
  FigureNumberLine,
  FigurePolyline,
  FigureAxis,
  FigureAxes,
  FigureSolid,
  CoordinateSpace,
  FigureSpec,
  DrawingSegment,
  DrawingStroke,
  DrawingPolygon,
  DrawingShape,
  DrawingCurve,
  DrawingCircle,
  DrawingRightAngleSquare,
  DrawingAngleArc,
  DrawingLengthTick,
  DrawingDot,
  DrawingPointLabel,
  DrawingFreeLabel,
  DrawingNumberLine,
  DrawingPolyline,
  DrawingText,
  DrawingAxis,
  DrawingAxes,
  DrawingModel,
  DrawingOptions,
  SolidEdge,
  SolidArc,
  SolidDrawing,
  SolidFace,
  CubeShade,
  DrawingCubeFace,
  DrawingTransformation,
} from './figure'
export {
  buildDrawingModel,
  expandSolid,
  formatNumber,
  angleDegrees,
  euclideanLength,
  isCollinear,
} from './figure'

export type {
  TransformationKind,
  FigureTransformation,
  FigureVector,
  FigureLine,
  FigureRay,
  TransformationMotion,
  Affine,
  SvgFrame,
  SvgBox,
  DrawingVector,
  FigureGeometryIssue,
  FigureGeometryIssueCode,
} from './transformations'
export {
  PRIME,
  affineAt,
  applyAffine,
  checkFigureGeometry,
  expandTransformations,
  imageName,
  imageOf,
  motionOf,
  placementToward,
  svgAffineAt,
  svgMatrix,
} from './transformations'

export type {
  ExpressionNode,
  ExpressionFunction,
  ExpressionError,
  Expression,
  ParseResult,
  ParseOptions,
  ExpressionConstant,
  CalculatorSyntax,
} from './expression'
export { parseExpression } from './expression'

export type {
  FigureFunction,
  FigureReading,
  FigureParameter,
  FunctionPlotSpec,
  CompiledFunction,
  DrawingFunctionCurve,
  DrawingCurveLabel,
  DrawingReading,
  DrawingFunctionPlot,
} from './function-plot'
export {
  buildFunctionPlot,
  bindFunction,
  compileFunctions,
  formatReadingValue,
  parameterScope,
  sampleCurve,
  solveFor,
} from './function-plot'

export type { FunctionIssue } from './function-rules'
export {
  checkFunctionPlot,
  MAX_FUNCTIONS,
  MAX_PARAMETER_NOTCHES,
  MAX_PARAMETERS,
  MAX_READINGS,
} from './function-rules'

export type {
  ChartKind,
  ChartDatum,
  ChartSeries,
  ChartSpec,
  ChartText,
  ChartValueAxis,
  ChartBar,
  ChartSector,
  ChartModel,
} from './chart'
export { buildChartModel, niceStep, valueScale, wrapLabel } from './chart'

export type { ChartIssue, ChartIssueCode } from './chart-rules'
export {
  checkChart,
  maxCategories,
  CHART_AXIS_FIELDS,
  CHART_MAX_CATEGORIES,
  CHART_MAX_GRADUATIONS,
  CHART_MIN_CATEGORIES,
  PIE_MAX_CATEGORIES,
} from './chart-rules'

export type {
  TreeOrientation,
  TreeNodeSpec,
  TreeSpec,
  TreeLabelRole,
  TreeLabelContent,
  TreeLabel,
  TreeBranch,
  TreePathRow,
  TreeModel,
  TreeLayoutOptions,
} from './tree'
export {
  buildTreeModel,
  estimateLatex,
  estimateRichText,
  outcomeText,
  productLatex,
  treeCollisions,
} from './tree'

export type {
  Rational,
  ParsedProbability,
  TreeIssue,
  TreeIssueCode,
  TreeIssueSeverity,
  TreeNodeInput,
} from './tree-rules'
export {
  checkTree,
  findPath,
  leafPaths,
  parseProbability,
  probabilityValue,
  rationalString,
  TREE_MAX_CHILDREN,
  TREE_MAX_DEPTH,
  TREE_MAX_LEAVES,
} from './tree-rules'

export type {
  SolidKind,
  SolidPlanePoint,
  SolidSectionPlane,
  SolidSection,
  SpherePoint,
  SolidSpec,
  SolidView,
  SolidShade,
  SolidLabel,
  SolidFrame,
  SolidGeometry,
  SolidKey,
  SolidStrokeState,
  SolidRun,
} from './solid'
export {
  buildSolidGeometry,
  projectSolid,
  solidStrokes,
  solidSphereRuns,
  clampView,
  dragView,
  stepView,
  dragVelocity,
  coastView,
  interpolateView,
  sameView,
  SOLID_INITIAL_VIEW,
  SOLID_SIZE,
  SOLID_VIEWBOX,
} from './solid'

export type { SolidIssue, SolidIssueCode } from './solid-rules'
export {
  checkSolid,
  solidNameCount,
  SOLID_KINDS,
  SOLID_DIMENSIONS,
  SOLID_SECTION_PLANES,
  SOLID_MAX_BASE_VERTICES,
  SOLID_MAX_SPHERE_LINES,
  SPHERE_ONLY_FIELDS,
} from './solid-rules'

export type {
  ScratchOperator,
  ScratchComparator,
  ScratchLogical,
  ScratchBoolean,
  ScratchValue,
  ScratchStatement,
  ScratchError,
  ScratchErrorCode,
  ScratchErrorParams,
  ScratchBlockType,
  ScratchParseResult,
  ScratchCategory,
  ScratchPart,
  ScratchBlock,
} from './scratch'
export { parseScratch, buildScratchModel } from './scratch'

export type {
  ScratchRuntimeValue,
  ScratchEvalError,
  ScratchEvalErrorCode,
  ScratchEvalResult,
  ScratchEvalOptions,
} from './scratch-eval'
export { evaluateScratch, toNumber } from './scratch-eval'

export type {
  CalculMode,
  CalculLine,
  CalculSpec,
  CalculParts,
  CalculSplit,
  CalculSplitError,
  CalculRow,
  CalculModel,
  CalculIssue,
  CalculIssueCode,
} from './calcul'
export {
  buildCalculModel,
  calculSteps,
  checkCalcul,
  focusRanges,
  scanLatex,
  splitCalculLine,
  wrapFocus,
  CALCUL_FOCUS_TONE,
  CALCUL_MAX_LINES,
  CALCUL_MIN_LINES,
  CALCUL_NOTE_MAX_LENGTH,
} from './calcul'

export type { DeckBlock, DeckSection, DeckInput, Diapo } from './deck'
export { buildDeck, RESERVED_DIAPO_IDS } from './deck'

export type { Tone, ToneIssue, ToneIssueCode } from './tone'
export { TONES, MAX_TONES_PER_BLOCK, isTone, toneArguments, checkTones } from './tone'

// Graphing calculator (ADR 0049)
export type {
  ModeAngle,
  LigneSaisie,
  ErreurLigne,
  LigneAnalysee,
  OptionsAnalyse,
  Rationnel,
} from './grapheur/langage'
export {
  analyserLignes,
  formaterRationnel,
  latexRationnel,
  MESSAGES as MESSAGES_CALCULATRICE,
  NOEUDS_MAX,
} from './grapheur/langage'
export { latexOf } from './grapheur/latex'
export { latexVersTexte } from './grapheur/latex-vers-texte'
export { deriver, simplifier, DeriveeTropLongue, type BudgetDerivee } from './grapheur/derivee'
export { compilerX, compilerXY, type FonctionXY } from './grapheur/compilation'
export { rationnelDepuisDecimal, rationnelDepuisNombre, valeurDe } from './grapheur/rationnel'
// Graphing calculator — implicit curves (ADR 0049)
export type { Fenetre, OptionsImplicite, PointSvg, TraceImplicite } from './grapheur/implicite'
export { BUDGET_IMPLICITE, BUDGET_IMPLICITE_MAX, traceImplicite } from './grapheur/implicite'
// Graphing calculator — the view: window, graduations, pan, zoom, drawing model (ADR 0049)
export type {
  TailleVue,
  CouleurCourbe,
  CourbeVue,
  CourbeDessinee,
  TexteVue,
  AxeVue,
  ModeleVue,
  OptionsVue,
  GeometrieCourbe,
} from './grapheur/vue'
export {
  ETENDUE_MIN,
  ETENDUE_MAX,
  CENTRE_MAX,
  PX_PAR_GRADUATION,
  fenetreParDefaut,
  borner,
  fenetreValide,
  zoomAutour,
  zoomAuCentre,
  deplacer,
  orthonormer,
  estOrthonorme,
  versSvg,
  depuisSvg,
  pasGraduation,
  decimalesDuPas,
  graduations,
  formaterNombre,
  formaterDecimal,
  grouperChiffres,
  nombreExact,
  dessinerCourbe,
  modeleVue,
} from './grapheur/vue'
// Graphing calculator — remarkable points of an explicit curve (ADR 0049 §4)
export type {
  CourbeExplicite,
  NaturePoint,
  PointRemarquable,
  ResultatPoints,
  OptionsPoints,
} from './grapheur/points-remarquables'
export {
  BUDGET_POINTS,
  POINTS_MAX,
  pointsRemarquables,
  pointsRemarquablesParCourbe,
} from './grapheur/points-remarquables'
// Graphing calculator — the course block `calculatrice` (ADR 0049 §6)
export type { CalculatriceFenetre, CalculatriceIssue, CalculatriceSpec } from './calculatrice-rules'
export {
  checkCalculatrice,
  CALCULATRICE_CONSIGNE_MAX,
  CALCULATRICE_MAX_EXPRESSIONS,
  MESSAGES_BLOC_CALCULATRICE,
} from './calculatrice-rules'
// Picture (ADR 0065)
export type { PictureSpec } from './picture'
export { checkPicture, pictureUrl } from './picture'

// Text extract (ADR 0059)
export type {
  ExtractIssue,
  ExtractLayout,
  ExtractLink,
  ExtractPassage,
  ExtractSpec,
  GlossaryEntry,
  PictureLink,
} from './extract'
export {
  checkExtract,
  checkExtractLink,
  formatExtract,
  linkedRange,
  markGlossary,
  parseExtract,
} from './extract'
// Words picked in a passage (ADR 0060)
export type { PassageToken, PickWordsIssue } from './words'
export { checkPickWords, splitWords, wordsOf } from './words'
// Analysed sentence (ADR 0061)
export type {
  SentenceAgreement,
  SentenceIssue,
  SentencePart,
  SentenceRole,
  SentenceSpan,
  SentenceSpec,
} from './sentence'
export {
  SENTENCE_ROLES,
  bracketSentence,
  checkSentence,
  parseSentence,
  plainSentence,
  sentenceSpans,
} from './sentence'
// Typed answers: blanks and rewritten sentences (ADR 0062)
export type { TypedIssue } from './typed'
export { checkRewrite, checkTypedBlank, typedWords } from './typed'
// French tools: the conjugation machine and the sentence workshop (ADR 0066)
export type { Verb } from './conjugaison/verbs'
export { findVerb, foldVerb, suggestVerbs, VERBS } from './conjugaison/verbs'
export type { Mood, Person, Piece, PieceKind, TenseId, VerbForm } from './conjugaison/conjugate'
export {
  conjugate,
  conjugateTense,
  hasTense,
  personsOf,
  PERSONS,
  radicalsIn,
  TENSE_IDS,
  TENSES,
} from './conjugaison/conjugate'
export { compareForms, radicalsNote, recipe, verbNotes } from './conjugaison/explain'
export type { Challenge, HiddenPart } from './conjugaison/challenge'
export { checkChallenge, hide, hideable, makeChallenge } from './conjugaison/challenge'
export type { ConjugationIssue, ConjugationSpec } from './conjugaison/spec'
export { checkConjugation, isTense } from './conjugaison/spec'
export type {
  Bench,
  FrameResult,
  Place,
  Removal,
  Transform,
  Verdict,
  WorkshopGroup,
  WorkshopRole,
  WorkshopSentence,
} from './atelier/workshop'
export {
  changedWords,
  frameGroup,
  judge,
  moveTile,
  namingHint,
  observeMove,
  plainText,
  removeTile,
  replaceTile,
  restoreTile,
  startBench,
  tileText,
  transformSentence,
  TRANSFORMS,
  visibleTiles,
  WORKSHOP_ROLES,
  writeSentence,
} from './atelier/workshop'
export { findSentence, WORKSHOP_SENTENCES } from './atelier/sentences'
export type { WorkshopIssue, WorkshopSpec } from './atelier/spec'
export { checkWorkshop } from './atelier/spec'
// Maps and timelines (ADR 0068), and the two history-geography tools (ADR 0069)
export type { MapBase, MapBaseId } from './carte/bases'
export { MAP_BASE_IDS, MAP_BASES } from './carte/bases'
export type { MapArea, MapIssue, MapPlace, MapRoute, MapSide, MapSpec } from './carte/map'
export { checkMap, MAP_WIDTH, mapFrame, mapPosition, markOf } from './carte/map'
export type { Point, Projection, ProjectionId } from './carte/projections'
export { clipLatitudes, densify, PARALLELS, PROJECTION_IDS, PROJECTIONS } from './carte/projections'
export type { WorldRegion } from './carte/world'
export {
  compareAreas,
  mapArea,
  projectRegion,
  WORLD_REGION_IDS,
  WORLD_REGIONS,
} from './carte/world-shapes'
export type { TimelineEvent, TimelineIssue, TimelinePeriod, TimelineSpec } from './frise/timeline'
export { checkTimeline, eventDate, eventMark, timelineTicks, yearPosition } from './frise/timeline'
export {
  centuryBounds,
  centuryOf,
  centuryParts,
  formatYear,
  isYear,
  linear,
  millenniumOf,
  PERIODS,
  periodOf,
  toRoman,
  yearsBetween,
} from './frise/dates'
export type { CenturyQuestion } from './frise/challenge'
export { centuryChoice, centuryQuestion, centuryRule, gapRule } from './frise/challenge'
export type { Landmark, LandmarkQuestion } from './carte/quiz'
export { LANDMARKS, landmarkQuestion } from './carte/quiz'
