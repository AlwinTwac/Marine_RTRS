Public Class Incident
    Public Property IncidentId As Integer
    Public Property IncidentNumber As String
    Public Property VesselId As Integer?
    Public Property IncidentType As String
    Public Property Severity As String
    Public Property Status As String
    Public Property Latitude As Decimal?
    Public Property Longitude As Decimal?
    Public Property Description As String
    Public Property ReportedBy As Integer?
    Public Property AssignedTo As Integer?
    Public Property OccurredAt As DateTime
    Public Property ReportedAt As DateTime
    Public Property ResolvedAt As DateTime?
    Public Property WeatherConditions As String
    Public Property Casualties As Integer
    Public Property DamageAssessment As String
    Public Property ResponseActions As String
    Public Property LessonsLearned As String
    
    ' Navigation properties
    Public Property Vessel As Vessel
    Public Property Reporter As String
    Public Property AssignedUser As String

    Public Sub New()
        Status = "reported"
        Severity = "medium"
        OccurredAt = DateTime.UtcNow
        ReportedAt = DateTime.Now
        Casualties = 0
        IncidentNumber = GenerateIncidentNumber()
    End Sub

    Private Function GenerateIncidentNumber() As String
        Return $"INC-{DateTime.Now:yyyyMMdd}-{DateTime.Now.Ticks.ToString().Substring(10)}"
    End Function

    Public Function GetSeverityColor() As Color
        Select Case Severity.ToLower()
            Case "critical"
                Return Color.FromArgb(232, 17, 35)
            Case "high"
                Return Color.FromArgb(255, 140, 0)
            Case "medium"
                Return Color.FromArgb(255, 193, 7)
            Case "low"
                Return Color.FromArgb(40, 167, 69)
            Case Else
                Return Color.Gray
        End Select
    End Function

    Public Function GetStatusColor() As Color
        Select Case Status.ToLower()
            Case "reported"
                Return Color.FromArgb(255, 193, 7)
            Case "acknowledged"
                Return Color.FromArgb(0, 123, 255)
            Case "responding"
                Return Color.FromArgb(255, 140, 0)
            Case "resolved"
                Return Color.FromArgb(40, 167, 69)
            Case "closed"
                Return Color.Gray
            Case Else
                Return Color.Black
        End Select
    End Function

    Public Function IsActive() As Boolean
        Return Status.ToLower() <> "resolved" AndAlso Status.ToLower() <> "closed"
    End Function

    Public Overrides Function ToString() As String
        Return $"{IncidentNumber} - {IncidentType} ({Severity})"
    End Function
End Class
