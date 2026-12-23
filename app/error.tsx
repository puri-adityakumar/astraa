"use client"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { AlertTriangle, RefreshCw, Home, ArrowLeft, Copy, Check } from "lucide-react"
import { useEffect, useState } from "react"
import Link from "next/link"
import { FallbackSiteChrome } from "@/components/fallback-site-chrome"
// Sentry retired (issue #105): the capture below is commented out and errors
// are logged to the console instead. Uncomment with the import to restore.
// import * as Sentry from "@sentry/nextjs"

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const [copied, setCopied] = useState(false)
  const [showDetails, setShowDetails] = useState(false)

  useEffect(() => {
    console.error('Application error:', error)
    // Sentry.captureException(error)
  }, [error])

  const copyErrorDetails = async () => {
    const errorDetails = `Error: ${error.message}\nDigest: ${error.digest || 'N/A'}\nTimestamp: ${new Date().toISOString()}`
    try {
      await navigator.clipboard.writeText(errorDetails)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy error details:', err)
    }
  }

  return (
    <FallbackSiteChrome>
      <div className="min-h-[70vh] flex items-center justify-center p-4">
      <div className="w-full max-w-2xl error-recovery-entrance">
        <Card className="glass p-6 md:p-10 text-center space-y-8">
          {/* Animated Icon */}
          <div className="relative error-recovery-pulse">
            <div className="absolute inset-0 bg-destructive/20 rounded-full blur-xl" />
            <div className="relative mx-auto bg-destructive/10 w-20 h-20 rounded-full flex items-center justify-center">
              <AlertTriangle className="h-10 w-10 text-destructive" aria-hidden="true" />
            </div>
          </div>
          
          {/* Error Message */}
          <div className="space-y-4">
            <h1 className="text-3xl md:text-4xl font-bold text-destructive error-recovery-title">
              Oops!
            </h1>
            <div className="space-y-2">
              <h2 className="text-2xl md:text-3xl font-semibold">Something went wrong</h2>
              <p className="text-muted-foreground text-sm md:text-base max-w-md mx-auto">
                Don&apos;t worry, it&apos;s not your fault. An unexpected error occurred.
                Try refreshing the page or go back to continue.
              </p>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button 
              size="lg" 
              onClick={reset}
              className="min-w-[140px] flex items-center gap-2"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Try Again
            </Button>
            <Button 
              variant="outline" 
              size="lg"
              onClick={() => window.history.back()}
              className="min-w-[140px] flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Go Back
            </Button>
          </div>

          {/* Secondary Actions */}
          <div className="pt-4 border-t border-border space-y-4">
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="flex items-center gap-2"
              >
                <Link href="/">
                  <Home className="h-4 w-4" aria-hidden="true" />
                  Return Home
                </Link>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowDetails(!showDetails)}
                className="flex items-center gap-2"
              >
                {showDetails ? 'Hide' : 'Show'} Error Details
              </Button>
            </div>

            {/* Error Details */}
            {showDetails && (
              <div className="text-left error-recovery-details">
                <div className="min-h-0">
                  <div className="bg-muted/50 rounded-lg p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-muted-foreground uppercase">
                        Error Details
                      </p>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={copyErrorDetails}
                        className="h-8 px-2 flex items-center gap-1"
                      >
                        {copied ? (
                          <>
                            <Check className="h-3 w-3" aria-hidden="true" />
                            <span className="text-xs">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" aria-hidden="true" />
                            <span className="text-xs">Copy</span>
                          </>
                        )}
                      </Button>
                    </div>
                    <div className="text-sm space-y-1">
                      <p className="font-mono text-xs break-all">
                        <span className="font-semibold">Message:</span> {error.message}
                      </p>
                      {error.digest && (
                        <p className="font-mono text-xs break-all">
                          <span className="font-semibold">Digest:</span> {error.digest}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </Card>
      </div>
      </div>
    </FallbackSiteChrome>
  )
}
