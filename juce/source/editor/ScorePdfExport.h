#pragma once

#include <juce_gui_basics/juce_gui_basics.h>
#include <functional>

namespace soundshed::editor
{
// Editor-only operation. The destination is chosen by the user, never supplied by JavaScript.
void exportScorePdf(juce::Component& parent, const juce::var& request,
                    std::function<void(juce::var)> complete);
void cancelScorePdfExport(juce::Component& parent);
} // namespace soundshed::editor
