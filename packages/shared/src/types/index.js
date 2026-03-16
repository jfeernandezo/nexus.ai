"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.JobStatus = exports.ReportType = exports.AgencyPlan = exports.UserRole = exports.Platform = void 0;
var Platform;
(function (Platform) {
    Platform["GOOGLE_ADS"] = "GOOGLE_ADS";
    Platform["META_ADS"] = "META_ADS";
    Platform["TIKTOK_ADS"] = "TIKTOK_ADS";
})(Platform || (exports.Platform = Platform = {}));
var UserRole;
(function (UserRole) {
    UserRole["SUPER_ADMIN"] = "SUPER_ADMIN";
    UserRole["AGENCY_ADMIN"] = "AGENCY_ADMIN";
    UserRole["AGENCY_MEMBER"] = "AGENCY_MEMBER";
    UserRole["CLIENT_VIEWER"] = "CLIENT_VIEWER";
})(UserRole || (exports.UserRole = UserRole = {}));
var AgencyPlan;
(function (AgencyPlan) {
    AgencyPlan["STARTER"] = "STARTER";
    AgencyPlan["GROWTH"] = "GROWTH";
    AgencyPlan["ENTERPRISE"] = "ENTERPRISE";
})(AgencyPlan || (exports.AgencyPlan = AgencyPlan = {}));
var ReportType;
(function (ReportType) {
    ReportType["PERFORMANCE"] = "PERFORMANCE";
    ReportType["CREATIVE"] = "CREATIVE";
    ReportType["AUDIENCE"] = "AUDIENCE";
    ReportType["COMPETITIVE"] = "COMPETITIVE";
    ReportType["EXECUTIVE"] = "EXECUTIVE";
})(ReportType || (exports.ReportType = ReportType = {}));
var JobStatus;
(function (JobStatus) {
    JobStatus["PENDING"] = "PENDING";
    JobStatus["RUNNING"] = "RUNNING";
    JobStatus["COMPLETED"] = "COMPLETED";
    JobStatus["FAILED"] = "FAILED";
    JobStatus["CANCELLED"] = "CANCELLED";
})(JobStatus || (exports.JobStatus = JobStatus = {}));
//# sourceMappingURL=index.js.map