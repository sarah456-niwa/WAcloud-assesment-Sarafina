using Wacloud.Domain.Enums;
using Wacloud.Domain.Workflow;
using Xunit;

namespace Wacloud.Tests;

public class TicketWorkflowTests
{
    [Theory]
    [InlineData(TicketStatus.Open, TicketStatus.InProgress, true)]
    [InlineData(TicketStatus.Open, TicketStatus.Escalated, true)]
    [InlineData(TicketStatus.InProgress, TicketStatus.Escalated, true)]
    [InlineData(TicketStatus.Escalated, TicketStatus.Resolved, true)]
    [InlineData(TicketStatus.Resolved, TicketStatus.Closed, true)]
    [InlineData(TicketStatus.Closed, TicketStatus.InProgress, false)]
    [InlineData(TicketStatus.Closed, TicketStatus.Open, false)]
    [InlineData(TicketStatus.Open, TicketStatus.Closed, false)]
    [InlineData(TicketStatus.InProgress, TicketStatus.Open, false)]
    [InlineData(TicketStatus.Open, TicketStatus.Open, false)]
    public void CanTransition_EnforcesStateMachineRules(
        TicketStatus from,
        TicketStatus to,
        bool expected)
    {
        var actual = TicketWorkflow.CanTransition(from, to);
        Assert.Equal(expected, actual);
    }

    [Fact]
    public void ParseStatus_HandlesSpacesAndCase()
    {
        Assert.Equal(TicketStatus.InProgress, TicketWorkflow.ParseStatus("in progress"));
        Assert.Equal(TicketStatus.Escalated, TicketWorkflow.ParseStatus("ESCALATED"));
    }

    [Fact]
    public void ParseCategory_HandlesGeneralInquiry()
    {
        Assert.Equal(TicketCategory.GeneralInquiry, TicketWorkflow.ParseCategory("General Inquiry"));
    }
}
