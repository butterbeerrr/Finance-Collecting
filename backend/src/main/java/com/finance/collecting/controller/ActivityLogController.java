package com.finance.collecting.controller;

import com.finance.collecting.dto.ActivityLogDto;
import com.finance.collecting.dto.CreateActivityLogRequest;
import com.finance.collecting.service.ActivityLogService;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/activity-logs")
@RequiredArgsConstructor
public class ActivityLogController {

    private final ActivityLogService activityLogService;

    @GetMapping
    public List<ActivityLogDto> listLogs(
            @RequestParam(required = false) String invoiceTypeId,
            @RequestParam(required = false) Long invoiceId
    ) {
        return activityLogService.listLogs(invoiceTypeId, invoiceId);
    }

    @PostMapping
    public ActivityLogDto createLog(@RequestBody CreateActivityLogRequest request) {
        return activityLogService.createLog(request);
    }
}
