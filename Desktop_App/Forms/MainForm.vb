Imports System.Threading.Tasks
Imports System.Configuration

Public Class MainForm
    Private vesselManager As VesselManager
    Private incidentManager As IncidentManager
    Private alertManager As AlertManager
    Private apiClient As ApiClient
    Private refreshTimer As Timer
    Private isConnected As Boolean = False

    Private Sub MainForm_Load(sender As Object, e As EventArgs) Handles MyBase.Load
        Try
            InitializeComponents()
            InitializeManagers()
            SetupTimer()
            LoadDashboardData()
            UpdateConnectionStatus()
        Catch ex As Exception
            MessageBox.Show($"Error initializing application: {ex.Message}", "Initialization Error", MessageBoxButtons.OK, MessageBoxIcon.Error)
        End Try
    End Sub

    Private Sub InitializeComponents()
        ' Set form properties
        Me.Text = "Maritime Emergency Response System - Control Center"
        Me.WindowState = FormWindowState.Maximized
        Me.Icon = My.Resources.MERSIcon

        ' Initialize status strip
        StatusLabel.Text = "Initializing..."
        ConnectionStatusLabel.Text = "Disconnected"
        ConnectionStatusLabel.ForeColor = Color.Red

        ' Setup dashboard panels
        SetupDashboardPanels()
    End Sub

    Private Sub InitializeManagers()
        apiClient = New ApiClient(ConfigurationManager.AppSettings("ApiBaseUrl"))
        vesselManager = New VesselManager()
        incidentManager = New IncidentManager()
        alertManager = New AlertManager()

        ' Subscribe to events
        AddHandler alertManager.AlertReceived, AddressOf OnAlertReceived
        AddHandler vesselManager.VesselPositionUpdated, AddressOf OnVesselPositionUpdated
        AddHandler incidentManager.IncidentStatusChanged, AddressOf OnIncidentStatusChanged
    End Sub

    Private Sub SetupTimer()
        refreshTimer = New Timer()
        refreshTimer.Interval = Integer.Parse(ConfigurationManager.AppSettings("AutoRefreshInterval")) * 1000
        AddHandler refreshTimer.Tick, AddressOf RefreshTimer_Tick
        refreshTimer.Start()
    End Sub

    Private Sub SetupDashboardPanels()
        ' Active Vessels Panel
        ActiveVesselsLabel.Text = "Loading..."
        ActiveVesselsLabel.Font = New Font("Segoe UI", 24, FontStyle.Bold)
        ActiveVesselsLabel.ForeColor = Color.FromArgb(0, 120, 215)

        ' Active Incidents Panel
        ActiveIncidentsLabel.Text = "Loading..."
        ActiveIncidentsLabel.Font = New Font("Segoe UI", 24, FontStyle.Bold)
        ActiveIncidentsLabel.ForeColor = Color.FromArgb(232, 17, 35)

        ' Active Alerts Panel
        ActiveAlertsLabel.Text = "Loading..."
        ActiveAlertsLabel.Font = New Font("Segoe UI", 24, FontStyle.Bold)
        ActiveAlertsLabel.ForeColor = Color.FromArgb(255, 140, 0)

        ' System Status Panel
        SystemStatusLabel.Text = "Loading..."
        SystemStatusLabel.Font = New Font("Segoe UI", 24, FontStyle.Bold)
        SystemStatusLabel.ForeColor = Color.FromArgb(16, 137, 62)
    End Sub

    Private Async Sub LoadDashboardData()
        Try
            StatusLabel.Text = "Loading dashboard data..."

            ' Load vessel count
            Dim vesselCount = Await vesselManager.GetActiveVesselCountAsync()
            ActiveVesselsLabel.Text = vesselCount.ToString()

            ' Load incident count
            Dim incidentCount = Await incidentManager.GetActiveIncidentCountAsync()
            ActiveIncidentsLabel.Text = incidentCount.ToString()

            ' Load alert count
            Dim alertCount = Await alertManager.GetActiveAlertCountAsync()
            ActiveAlertsLabel.Text = alertCount.ToString()

            ' Update system status
            SystemStatusLabel.Text = "OPERATIONAL"
            SystemStatusLabel.ForeColor = Color.FromArgb(16, 137, 62)

            ' Load recent activities
            LoadRecentActivities()

            StatusLabel.Text = "Dashboard loaded successfully"
            isConnected = True
            UpdateConnectionStatus()

        Catch ex As Exception
            StatusLabel.Text = "Error loading dashboard data"
            SystemStatusLabel.Text = "ERROR"
            SystemStatusLabel.ForeColor = Color.FromArgb(232, 17, 35)
            isConnected = False
            UpdateConnectionStatus()
        End Try
    End Sub

    Private Async Sub LoadRecentActivities()
        Try
            Dim recentIncidents = Await incidentManager.GetRecentIncidentsAsync(10)
            RecentActivitiesListView.Items.Clear()

            For Each incident In recentIncidents
                Dim item As New ListViewItem(incident.IncidentNumber)
                item.SubItems.Add(incident.IncidentType.ToString())
                item.SubItems.Add(incident.Severity.ToString())
                item.SubItems.Add(incident.Status.ToString())
                item.SubItems.Add(incident.OccurredAt.ToString("yyyy-MM-dd HH:mm"))
                item.Tag = incident

                ' Set color based on severity
                Select Case incident.Severity.ToString().ToLower()
                    Case "critical"
                        item.BackColor = Color.FromArgb(255, 235, 235)
                        item.ForeColor = Color.FromArgb(232, 17, 35)
                    Case "high"
                        item.BackColor = Color.FromArgb(255, 245, 235)
                        item.ForeColor = Color.FromArgb(255, 140, 0)
                    Case "medium"
                        item.BackColor = Color.FromArgb(255, 255, 235)
                        item.ForeColor = Color.FromArgb(255, 193, 7)
                End Select

                RecentActivitiesListView.Items.Add(item)
            Next

        Catch ex As Exception
            StatusLabel.Text = "Error loading recent activities"
        End Try
    End Sub

    Private Sub UpdateConnectionStatus()
        If isConnected Then
            ConnectionStatusLabel.Text = "Connected"
            ConnectionStatusLabel.ForeColor = Color.FromArgb(16, 137, 62)
        Else
            ConnectionStatusLabel.Text = "Disconnected"
            ConnectionStatusLabel.ForeColor = Color.FromArgb(232, 17, 35)
        End If
    End Sub

    Private Async Sub RefreshTimer_Tick(sender As Object, e As EventArgs)
        If isConnected Then
            Await LoadDashboardData()
        End If
    End Sub

    ' Event Handlers
    Private Sub OnAlertReceived(alert As Alert)
        Me.Invoke(Sub()
                      ' Flash the form or show notification
                      Me.FlashWindow()
                      
                      ' Update alert count
                      Dim currentCount = Integer.Parse(ActiveAlertsLabel.Text)
                      ActiveAlertsLabel.Text = (currentCount + 1).ToString()

                      ' Add to recent activities if it's an incident alert
                      If alert.IncidentId.HasValue Then
                          LoadRecentActivities()
                      End If

                      ' Show alert notification
                      ShowAlertNotification(alert)
                  End Sub)
    End Sub

    Private Sub OnVesselPositionUpdated(vesselId As Integer, position As Position)
        ' Update vessel tracking display if visible
        If Application.OpenForms.OfType(Of VesselTrackingForm)().Any() Then
            Dim trackingForm = Application.OpenForms.OfType(Of VesselTrackingForm)().First()
            trackingForm.UpdateVesselPosition(vesselId, position)
        End If
    End Sub

    Private Sub OnIncidentStatusChanged(incident As Incident)
        Me.Invoke(Sub()
                      LoadRecentActivities()
                  End Sub)
    End Sub

    Private Sub ShowAlertNotification(alert As Alert)
        Dim notification As New Form()
        notification.Text = "Emergency Alert"
        notification.Size = New Size(400, 200)
        notification.StartPosition = FormStartPosition.CenterScreen
        notification.TopMost = True
        notification.BackColor = Color.FromArgb(232, 17, 35)
        notification.ForeColor = Color.White

        Dim titleLabel As New Label()
        titleLabel.Text = alert.Title
        titleLabel.Font = New Font("Segoe UI", 12, FontStyle.Bold)
        titleLabel.Dock = DockStyle.Top
        titleLabel.Height = 40
        titleLabel.TextAlign = ContentAlignment.MiddleCenter

        Dim messageLabel As New Label()
        messageLabel.Text = alert.Message
        messageLabel.Font = New Font("Segoe UI", 10)
        messageLabel.Dock = DockStyle.Fill
        messageLabel.TextAlign = ContentAlignment.MiddleCenter

        Dim acknowledgeButton As New Button()
        acknowledgeButton.Text = "Acknowledge"
        acknowledgeButton.Dock = DockStyle.Bottom
        acknowledgeButton.Height = 40
        AddHandler acknowledgeButton.Click, Sub() notification.Close()

        notification.Controls.Add(messageLabel)
        notification.Controls.Add(titleLabel)
        notification.Controls.Add(acknowledgeButton)

        notification.Show()
    End Sub

    ' Menu Event Handlers
    Private Sub VesselTrackingMenuItem_Click(sender As Object, e As EventArgs) Handles VesselTrackingMenuItem.Click
        Dim trackingForm As New VesselTrackingForm()
        trackingForm.Show()
    End Sub

    Private Sub IncidentManagementMenuItem_Click(sender As Object, e As EventArgs) Handles IncidentManagementMenuItem.Click
        Dim incidentForm As New IncidentManagementForm()
        incidentForm.Show()
    End Sub

    Private Sub AlertManagementMenuItem_Click(sender As Object, e As EventArgs) Handles AlertManagementMenuItem.Click
        Dim alertForm As New AlertManagementForm()
        alertForm.Show()
    End Sub

    Private Sub ExitMenuItem_Click(sender As Object, e As EventArgs) Handles ExitMenuItem.Click
        Application.Exit()
    End Sub

    ' Dashboard Panel Click Events
    Private Sub ActiveVesselsPanel_Click(sender As Object, e As EventArgs) Handles ActiveVesselsPanel.Click
        VesselTrackingMenuItem_Click(sender, e)
    End Sub

    Private Sub ActiveIncidentsPanel_Click(sender As Object, e As EventArgs) Handles ActiveIncidentsPanel.Click
        IncidentManagementMenuItem_Click(sender, e)
    End Sub

    Private Sub ActiveAlertsPanel_Click(sender As Object, e As EventArgs) Handles ActiveAlertsPanel.Click
        AlertManagementMenuItem_Click(sender, e)
    End Sub

    Private Sub RecentActivitiesListView_DoubleClick(sender As Object, e As EventArgs) Handles RecentActivitiesListView.DoubleClick
        If RecentActivitiesListView.SelectedItems.Count > 0 Then
            Dim incident = DirectCast(RecentActivitiesListView.SelectedItems(0).Tag, Incident)
            Dim incidentForm As New IncidentManagementForm(incident.IncidentId)
            incidentForm.Show()
        End If
    End Sub

    Private Sub MainForm_FormClosing(sender As Object, e As FormClosingEventArgs) Handles MyBase.FormClosing
        If refreshTimer IsNot Nothing Then
            refreshTimer.Stop()
            refreshTimer.Dispose()
        End If
    End Sub
End Class

' Extension method for flashing window
Public Module WindowExtensions
    <System.Runtime.InteropServices.DllImport("user32.dll")>
    Private Function FlashWindow(hwnd As IntPtr, bInvert As Boolean) As Boolean
    End Function

    <System.Runtime.InteropServices.Extension()>
    Public Sub FlashWindow(form As Form)
        FlashWindow(form.Handle, True)
    End Sub
End Module
