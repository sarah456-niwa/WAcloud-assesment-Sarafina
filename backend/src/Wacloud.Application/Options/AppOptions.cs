namespace Wacloud.Application.Options;

public class JwtOptions
{
    public const string SectionName = "Jwt";
    public string Issuer { get; set; } = "Wacloud.Api";
    public string Audience { get; set; } = "Wacloud.Client";
    public string SigningKey { get; set; } = string.Empty;
    public int ExpirationMinutes { get; set; } = 120;
}

public class SlaMonitoringOptions
{
    public const string SectionName = "SlaMonitoring";
    public bool Enabled { get; set; } = true;
    public int IntervalMinutes { get; set; } = 2;
    public int ApproachingThresholdPercent { get; set; } = 75;
    public int CriticalHours { get; set; } = 1;
    public int HighHours { get; set; } = 4;
    public int MediumHours { get; set; } = 24;
    public int LowHours { get; set; } = 48;
}

public class DatabaseOptions
{
    public const string SectionName = "Database";
    public bool AutoMigrate { get; set; } = false;
    public bool SeedDemoData { get; set; } = false;
}
