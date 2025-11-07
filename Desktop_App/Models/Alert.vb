Public Class Alert
    Public Property AlertId As Integer
    Public Property IncidentId As Integer?
    Public Property VesselId As Integer?
    Public Property AlertType As String
    Public Property Priority As String
    Public Property Title As String
    Public Property Message As String
    Public Property TriggeredBy As String
    Public Property TriggeredByUser As Integer?
    Public Property Latitude As Decimal?
    Public Property Longitude As Decimal?
    Public Property RadiusKm As Decimal
    Public Property IsActive As Boolean
    Public Property CreatedAt As DateTime
    Public Property ExpiresAt As DateTime?
    Public Property AcknowledgedAt As DateTime?

    ' Navigation properties
    Public Property Incident As Incident
    Public Property Vessel As Vessel
    Public Property TriggerUser As String

    Public Sub New()
        AlertType = "information"
        Priority = "normal"
        TriggeredBy = "manual"
        RadiusKm = 10.0D
        IsActive = True
        CreatedAt = DateTime.Now
    End Sub

    Public Function GetPriorityColor() As Color
        Select Case Priority.ToLower()
            Case "urgent"
                Return Color.FromArgb(232, 17, 35)
            Case "high"
                Return Color.FromArgb(255, 140, 0)
            Case "normal"
                Return Color.FromArgb(0, 123, 255)
            Case "low"
                Return Color.FromArgb(108, 117, 125)
            Case Else
                Return Color.Gray
        End Select
    End Function

    Public Function GetAlertTypeIcon() As String
        Select Case AlertType.ToLower()
            Case "emergency"
                Return "🚨"
            Case "warning"
                Return "⚠️"
            Case "information"
                Return "ℹ️"
            Case "test"
                Return "🧪"
            Case Else
                Return "📢"
        End Select
    End Function

    Public Function IsExpired() As Boolean
        Return ExpiresAt.HasValue AndAlso DateTime.Now > ExpiresAt.Value
    End Function

    Public Function IsAcknowledged() As Boolean
        Return AcknowledgedAt.HasValue
    End Function

    Public Function GetTimeRemaining() As TimeSpan?
        If ExpiresAt.HasValue Then
            Dim remaining = ExpiresAt.Value - DateTime.Now
            Return If(remaining.TotalSeconds > 0, remaining, TimeSpan.Zero)
        End If
        Return Nothing
    End Function

    Public Overrides Function ToString() As String
        Return $"{GetAlertTypeIcon()} {Title} ({Priority})"
    End Function
End Class
